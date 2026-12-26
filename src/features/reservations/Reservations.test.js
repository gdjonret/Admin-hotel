import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Reservations from './Reservations';
import * as api from '../../api/reservations';
import { todayYmdTZ, addDaysYmd } from '../../lib/dates';

let mockParams;
let mockIsAdmin = true;
jest.mock('react-router-dom', () => {
  const { useState } = require('react');
  return { useLocation: () => ({ state: null }), useSearchParams: () => {
    const [params, setParams] = useState(mockParams);
    return [params, require('react').useCallback((next) => setParams(new URLSearchParams(next)), [])];
  } };
}, { virtual: true });
jest.mock('../../api/reservations');
jest.mock('../../api/rooms', () => ({ getAllRooms: jest.fn() }));
jest.mock('../../api/http', () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock('../../utils/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('../../hooks/useRole', () => ({ useRole: () => ({ isAdmin: mockIsAdmin }) }));
jest.mock('../../context/RoomContext', () => ({ useRooms: () => ({ getRoomPrice: () => 0, rooms: [] }) }));
jest.mock('../../hooks/useTaxCalculation', () => ({
  useTaxCalculation: () => ({ calculateTaxes: (rate, nights) => ({ grandTotal: rate * nights }) })
}));
function mockWindow(name) {
  return { __esModule: true, default: ({ reservation }) => <div role="dialog">{name} {reservation?.guestName}</div> };
}
jest.mock('./components/modals/AddReservationModal', () => mockWindow('Nouvelle'));
jest.mock('./components/modals/AssignRoomModal', () => mockWindow('Chambre'));
jest.mock('./components/modals/CheckInConfirmModal', () => mockWindow('Arrivée'));
jest.mock('./components/modals/CheckOutConfirmModal', () => mockWindow('Départ'));
jest.mock('./components/modals/EditReservationModal', () => mockWindow('Modifier'));
jest.mock('./components/modals/PaymentHistoryModal', () => mockWindow('Paiements'));
jest.mock('./components/modals/ReceiptModal', () => mockWindow('Reçu'));
jest.mock('./components/modals/ViewReservationModal', () => mockWindow('Détails'));

const today = todayYmdTZ('Africa/Ndjamena');
const day = (n) => addDaysYmd(today, n);
const base = { roomType: 'Deluxe Room', pricePerNight: 25000, totalPrice: 50000 };
const server = [
  { ...base, id: 1, status: 'PENDING', guestName: 'Hawa', checkInDate: day(5), checkOutDate: day(7) },
  { ...base, id: 2, status: 'CONFIRMED', guestName: 'Mahamat', roomNumber: '014', checkInDate: today, checkOutDate: day(2) },
  { ...base, id: 3, status: 'CHECKED_IN', guestName: 'Omar', city: 'Paris', country: 'FR', specialRequests: 'Arrive tard le soir', roomNumber: '012', checkInDate: day(-2), checkOutDate: day(1) },
  { ...base, id: 4, status: 'CHECKED_OUT', guestName: 'Sophie', roomNumber: '011', checkInDate: day(-5), checkOutDate: day(-3), amountPaid: 30000 },
  { ...base, id: 5, status: 'NO_SHOW', guestName: 'Khadija', checkInDate: day(-2), checkOutDate: day(1), cancelledAt: new Date().toISOString() },
  { ...base, id: 6, status: 'CANCELLED', guestName: 'Eric', checkInDate: day(-2), checkOutDate: day(1) }
];

const open = async (link = '') => {
  mockParams = new URLSearchParams(link);
  render(<Reservations />);
  await waitFor(() => expect(api.getAllReservations).toHaveBeenCalled());
  await waitFor(() => expect(screen.queryByText('Chargement des réservations…')).toBeNull());
};
const PANEL = /^Réservation de/;
const buttons = () => within(screen.getByRole('region', { name: PANEL })).getAllByRole('button').map((button) => button.textContent).filter(Boolean);

beforeEach(() => {
  jest.clearAllMocks();
  mockIsAdmin = true;
  api.getAllReservations.mockResolvedValue(server);
});

test('each booking offers the action it needs first', async () => {
  await open();
  const first = (name) => { fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}`) })); return buttons()[0]; };
  expect(first('Hawa')).toBe('Confirmer la réservation');
  expect(first('Mahamat')).toBe("Enregistrer l’arrivée");
  expect(first('Omar')).toBe('Enregistrer le départ');
  fireEvent.click(screen.getByRole('button', { name: 'Passées' }));
  expect(screen.getByText(/^Reste 20.000$/)).toBeTruthy();
  expect(first('Sophie')).toBe('Voir le reçu');
  fireEvent.click(screen.getByRole('button', { name: /^Annulées/ }));
  expect(first('Khadija')).toBe('Restaurer la réservation');
  expect(first('Eric')).toBe('Voir tous les détails');
});

test('the panel shows where the client comes from and what they asked, when it is known', async () => {
  await open();
  fireEvent.click(screen.getByText('Omar'));
  expect(within(screen.getByRole('region', { name: PANEL })).getByText('Paris, France')).toBeTruthy();
  expect(within(screen.getByRole('region', { name: PANEL })).getByText('Arrive tard le soir')).toBeTruthy();
  fireEvent.click(screen.getByText('Mahamat'));
  expect(document.querySelector('.bk-home')).toBeNull();
  expect(screen.queryByText('Demande spéciale')).toBeNull();
});

test('payments and deletion are for administrators', async () => {
  mockIsAdmin = false;
  await open('tab=cancelled');
  fireEvent.click(screen.getByRole('button', { name: /^Khadija/ }));
  expect(buttons()).not.toContain('Supprimer définitivement');
  fireEvent.click(screen.getByRole('button', { name: /En cours/ }));
  fireEvent.click(screen.getByRole('button', { name: /^Omar/ }));
  expect(buttons()).not.toContain('Enregistrer un paiement');
  expect(buttons()).toContain('Ajouter des frais');
});

test.each([
  ['tab=all&action=checkin&bookingId=2', 'Arrivée Mahamat'],
  ['tab=all&action=checkout&bookingId=3', 'Départ Omar'],
  ['action=new', 'Nouvelle']
])('the dashboard link %s opens its window', async (link, text) => {
  await open(link);
  expect(screen.getByRole('dialog').textContent.trim()).toBe(text);
});

test('the dashboard link to a booking opens its details, never a wrong window', async () => {
  await open('tab=all&action=checkin&bookingId=4');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('heading', { name: 'Sophie' })).toBeTruthy();
});

test('a server problem is never shown as an empty list', async () => {
  api.getAllReservations.mockRejectedValue(new Error('panne'));
  await open();
  expect(screen.getByRole('alert').textContent).toMatch(/n’ont pas pu être chargées/);
  api.getAllReservations.mockResolvedValue(server);
  fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
  expect(await screen.findByRole('button', { name: /^Omar/ })).toBeTruthy();
});

test('cancelling asks first, then tells the server', async () => {
  api.cancelReservation.mockResolvedValue({});
  await open();
  fireEvent.click(screen.getByRole('button', { name: /^Mahamat/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Annuler la réservation' }));
  expect(api.cancelReservation).not.toHaveBeenCalled();
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui, annuler' }));
  await waitFor(() => expect(api.cancelReservation).toHaveBeenCalledWith(2));
  await act(async () => {});
});

test('the home page can ask for the bookings to confirm only', async () => {
  await open('tab=all&only=pending');
  expect(screen.getByRole('button', { name: /^Hawa/ })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /^Omar/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Tout afficher' }));
  expect(screen.getByRole('button', { name: /^Omar/ })).toBeTruthy();
});

test('a search without result can be cleared', async () => {
  await open();
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
  fireEvent.click(screen.getAllByRole('button', { name: 'Effacer la recherche' })[1]);
  expect(screen.getByRole('searchbox').value).toBe('');
  expect(screen.getByRole('button', { name: /^Omar/ })).toBeTruthy();
});
