import { fireEvent, render, screen } from '@testing-library/react';
import Dashboard from './Dashboard';
import http from '../../api/http';
import { addDaysYmd, todayYmdTZ } from '../../lib/dates';

const mockNavigate = jest.fn();
let mockIsAdmin = true;

jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }), { virtual: true });
jest.mock('../../api/http', () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock('../../context/RoomContext', () => ({ useRooms: () => ({ getRoomPrice: () => 0 }) }));
jest.mock('../../hooks/useTaxCalculation', () => ({
  useTaxCalculation: () => ({ loading: false, calculateTaxes: (rate, nights, extras) => ({ grandTotal: rate * nights + extras }) })
}));
jest.mock('../../hooks/useRole', () => ({ useRole: () => ({ isAdmin: mockIsAdmin }) }));

const answers = {
  stats: { occupiedRooms: 5, totalRooms: 12, availableRooms: 6, maintenanceRooms: 1, occupancyRate: 42, todaysRevenue: 285000, monthlyRevenue: 1 },
  'todays-arrivals': [{ id: 1, guestName: 'Client A', roomNumber: '104', nights: 2, status: 'CONFIRMED' },
    { id: 2, guestName: 'Client B', roomNumber: '105', nights: 1, status: 'PENDING' }],
  'todays-departures': [{ id: 5, guestName: 'Client E', roomNumber: '102', daysLate: 1, status: 'CHECKED_IN' }],
  'pending-bookings': [{ id: 8 }],
  alerts: [{ id: 'x', type: 'overdue_checkout', bookingId: 5, title: 'Départ en retard', message: 'Client E' }]
};

const day = (n) => addDaysYmd(todayYmdTZ('Africa/Ndjamena'), n);
const serve = (changes = {}) => http.get.mockImplementation((url) => {
  const all = { bookings: { content: [] }, 'reports/period': { received: 175000 }, ...answers, ...changes };
  const answer = all[url.replace('/api/admin/', '').replace('dashboard/', '').split('?')[0]];
  return answer === 'error' ? Promise.reject(new Error('panne')) : Promise.resolve({ data: answer });
});

beforeEach(() => {
  mockIsAdmin = true;
  mockNavigate.mockClear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => console.error.mockRestore());

test('each button opens the right reservation window', async () => {
  serve({ 'pending-bookings': [{ id: 8 }, { id: 9 }], bookings: 'error', alerts: [...answers.alerts, { id: 'y', type: 'payment_pending', bookingId: 7, amount: 5000, title: 'Paiement en attente', message: 'Client G (R7) doit encore 5 000 FCFA' }] });
  render(<Dashboard />);
  fireEvent.click(await screen.findByRole('button', { name: "Enregistrer l’arrivée : Client A" }));
  fireEvent.click(screen.getByRole('button', { name: 'Voir la demande : Client B' }));
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer le départ : Client E' }));
  fireEvent.click(await screen.findByRole('button', { name: /^Client G/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Ouvrir la liste' }));
  fireEvent.click(screen.getByRole('button', { name: 'Nouvelle réservation' }));
  expect(mockNavigate.mock.calls.map(([url]) => url)).toEqual([
    '/reservations?tab=all&action=checkin&bookingId=1',
    '/reservations?tab=all&action=view&bookingId=2',
    '/reservations?tab=all&action=checkout&bookingId=5',
    '/reservations?tab=all&action=view&bookingId=7',
    '/reservations?tab=all&only=pending',
    '/reservations?action=new'
  ]);
  // The late guest appears once, not again as an alert
  expect(screen.getAllByText('Client E')).toHaveLength(1);
  expect(screen.getByText('En retard de 1 jour')).toBeTruthy();
});

test('only administrators see revenue and the link to the reports', async () => {
  serve();
  const { unmount } = render(<Dashboard />);
  fireEvent.click(await screen.findByRole('button', { name: /dans Rapports/ }));
  expect(mockNavigate).toHaveBeenCalledWith('/reports');
  expect(screen.getByText('Revenus du jour')).toBeTruthy();
  expect(screen.getByText(/^175.000 FCFA hier, journée entière$/)).toBeTruthy();
  unmount();

  mockIsAdmin = false;
  render(<Dashboard />);
  await screen.findByText('Chambres libres');
  expect(screen.queryByText(/Revenu|FCFA|Rapports/i)).toBeNull();
});

test('a quiet day says so, without empty panels', async () => {
  serve({ 'todays-arrivals': [], 'todays-departures': [], 'pending-bookings': [], alerts: [] });
  render(<Dashboard />);
  await screen.findByText('Aucun mouvement prévu');
  expect(screen.queryByText('À traiter')).toBeNull();
  expect(screen.queryByText('Réservations à confirmer')).toBeNull();
});

test('a failed schedule is not shown as a day without guests', async () => {
  serve({ 'todays-arrivals': 'error' });
  render(<Dashboard />);
  await screen.findByText('Les arrivées et les départs n’ont pas pu être chargés.');
  expect(screen.queryByText('Aucun mouvement prévu')).toBeNull();
  expect(screen.getAllByText('–')).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Réessayer' })).toBeTruthy();
  // The alert comes back because the guest's row is missing
  expect(await screen.findByRole('button', { name: 'Enregistrer' })).toBeTruthy();
});

test('works with an older server, which sends English texts and fewer details', async () => {
  serve({
    stats: { totalRooms: 12, availableRooms: 11, occupiedRooms: 1, occupancyRate: 8, todaysRevenue: 0 },
    'todays-arrivals': [{ id: 1, guestName: 'Client A', roomNumber: 'Not Assigned', nights: 2, status: 'CONFIRMED' }],
    'todays-departures': [{ id: 5, guestName: 'Client E', roomNumber: '102', checkOutTime: '12:00', status: 'CHECKED_IN' }],
    alerts: [{ id: 'x', type: 'overdue_checkout', bookingId: 5, title: 'Overdue Check-out', message: '' }]
  });
  render(<Dashboard />);
  expect(await screen.findByText('Chambre à attribuer')).toBeTruthy();
  expect(await screen.findByText('En retard')).toBeTruthy();
  expect(screen.getByText('À choisir')).toBeTruthy();
  expect(screen.queryByText(/Not Assigned|Overdue|NaN|undefined/)).toBeNull();
});

test('guests who are late or still owe money are shown from their bookings', async () => {
  serve({
    'todays-arrivals': [{ id: 1, guestName: 'Client A', roomNumber: '104', nights: 2, status: 'CONFIRMED' }],
    'todays-departures': [],
    alerts: [],
    bookings: { content: [
      { id: 1, status: 'CONFIRMED', guestName: 'Client A', checkInDate: day(-2), checkOutDate: day(1) },
      { id: 5, status: 'CHECKED_IN', guestName: 'Client E', roomNumber: '102', pricePerNight: 20000, totalPrice: 40000, amountPaid: 40000,
        checkInDate: day(-3), checkOutDate: day(-1) },
      { id: 6, status: 'CHECKED_OUT', guestName: 'Client F', totalPrice: 40000, amountPaid: 40000, checkInDate: day(-3), checkOutDate: day(-1),
        checkedOutAt: new Date().toISOString() }
    ] }
  });
  render(<Dashboard />);
  expect(await screen.findByText('En retard de 2 jours')).toBeTruthy();
  expect(screen.getByRole('button', { name: /^Client E Chambre 102, 1 nuit de plus 20.000$|^Client EChambre 102, 1 nuit de plus20.000$/ })).toBeTruthy();
  expect(screen.queryByText('Client F')).toBeNull();
  // Only one request waits: it opens at once
  fireEvent.click(screen.getByRole('button', { name: 'Voir la demande' }));
  expect(mockNavigate).toHaveBeenCalledWith('/reservations?tab=all&action=view&bookingId=8');
});
