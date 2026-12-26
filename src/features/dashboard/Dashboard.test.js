import { fireEvent, render, screen } from '@testing-library/react';
import Dashboard from './Dashboard';
import http from '../../api/http';

const mockNavigate = jest.fn();
let mockIsAdmin = true;

jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }), { virtual: true });
jest.mock('../../api/http', () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock('../../hooks/useRole', () => ({ useRole: () => ({ isAdmin: mockIsAdmin }) }));

const answers = {
  stats: { occupiedRooms: 5, totalRooms: 12, availableRooms: 6, maintenanceRooms: 1, occupancyRate: 42, todaysRevenue: 285000, monthlyRevenue: 1 },
  'todays-arrivals': [{ id: 1, guestName: 'Client A', roomNumber: '104', nights: 2, status: 'CONFIRMED' },
    { id: 2, guestName: 'Client B', roomNumber: '105', nights: 1, status: 'PENDING' }],
  'todays-departures': [{ id: 5, guestName: 'Client E', roomNumber: '102', daysLate: 1, status: 'CHECKED_IN' }],
  'pending-bookings': [{ id: 8 }],
  alerts: [{ id: 'x', type: 'overdue_checkout', bookingId: 5, title: 'Départ en retard', message: 'Client E' }]
};

const serve = (changes = {}) => http.get.mockImplementation((url) => {
  const answer = { ...answers, ...changes }[url.replace('/api/admin/dashboard/', '')];
  return answer === 'error' ? Promise.reject(new Error('panne')) : Promise.resolve({ data: answer });
});

beforeEach(() => {
  mockIsAdmin = true;
  mockNavigate.mockClear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => console.error.mockRestore());

test('each button opens the right reservation window', async () => {
  serve({ alerts: [...answers.alerts, { id: 'y', type: 'payment_pending', bookingId: 7, title: 'Paiement en attente', message: 'Client G' }] });
  render(<Dashboard />);
  fireEvent.click(await screen.findByRole('button', { name: "Enregistrer l'arrivée : Client A" }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmer : Client B' }));
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer le départ : Client E' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Voir' }));
  fireEvent.click(screen.getByRole('button', { name: 'Ouvrir la liste' }));
  fireEvent.click(screen.getByRole('button', { name: 'Nouvelle réservation' }));
  expect(mockNavigate.mock.calls.map(([url]) => url)).toEqual([
    '/reservations?tab=all&action=checkin&bookingId=1',
    '/reservations?tab=Pending&action=view&bookingId=2',
    '/reservations?tab=all&action=checkout&bookingId=5',
    '/reservations?tab=all&action=view&bookingId=7',
    '/reservations?tab=Pending',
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
  unmount();

  mockIsAdmin = false;
  render(<Dashboard />);
  await screen.findByText('Réservations totales');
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
  await screen.findByText('Impossible de charger les arrivées et les départs');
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
  expect(screen.getByText('Non assignée')).toBeTruthy();
  expect(screen.queryByText(/Not Assigned|Overdue|NaN|undefined/)).toBeNull();
});
