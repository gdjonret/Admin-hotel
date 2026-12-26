import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Rooms from './Rooms';
import http from '../../api/http';
import * as api from '../../api/rooms';
import { getAllReservations } from '../../api/reservations';
import { addDaysYmd, todayYmdTZ } from '../../lib/dates';

const mockNavigate = jest.fn();
let mockIsAdmin = true;
let mockRooms;
const mockRefetch = jest.fn(() => Promise.resolve());
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }), { virtual: true });
jest.mock('../../api/rooms');
jest.mock('../../api/reservations');
jest.mock('../../api/http', () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock('../../utils/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('../../hooks/useRole', () => ({ useRole: () => ({ isAdmin: mockIsAdmin }) }));
jest.mock('../../context/RoomContext', () => ({ useRooms: () => ({ rooms: mockRooms, loading: false, error: null, refetch: mockRefetch }) }));

const today = todayYmdTZ('Africa/Ndjamena');
const day = (n) => addDaysYmd(today, n);
const room = (id, status = 'Available') => ({ id, number: `01${id}`, roomTypeId: 1, type: 'Deluxe Room', capacity: 2, price: 25000, status });
const stay = (id, roomId, status, from, to, guestName) => ({ id, roomId, status, guestName, checkInDate: day(from), checkOutDate: day(to) });

beforeEach(async () => {
  jest.clearAllMocks();
  http.get.mockResolvedValue({ data: [{ id: 1, name: 'Deluxe Room', baseRate: 25000 }] });
  mockIsAdmin = true;
  mockRooms = [room(1), room(2, 'Occupied'), room(3, 'Occupied'), room(4, 'Reserved'), room(5, 'Reserved'), room(6, 'Maintenance'), room(7, 'Reserved')];
  getAllReservations.mockResolvedValue([
    stay(20, 2, 'CHECKED_IN', -2, 1, 'Fatimé'), stay(21, 2, 'CONFIRMED', 3, 5, 'Omar'),
    stay(30, 3, 'CHECKED_IN', -3, -1, 'Issa'),
    stay(40, 4, 'CONFIRMED', 0, 2, 'Awa'),
    stay(50, 5, 'CONFIRMED', 4, 6, 'Zara'),
    stay(70, 7, 'CONFIRMED', -5, -2, 'Ancien'), stay(71, 7, 'CANCELLED', 0, 2, 'Annulé'),
    stay(80, null, 'CONFIRMED', 0, 1, 'Sans chambre')
  ]);
});

const open = async () => {
  render(<Rooms />);
  await waitFor(() => expect(screen.queryByText('Chargement des chambres…')).toBeNull());
};
const PANEL = /^Chambre \d/;
const row = (number) => screen.getByRole('button', { name: new RegExp(`^Chambre ${number}`) });
const actions = (number) => {
  fireEvent.click(row(number));
  return within(screen.getByRole('region', { name: PANEL })).getAllByRole('button').map((button) => button.textContent).filter(Boolean);
};

test('each room shows what happens today, from its bookings', async () => {
  await open();
  expect(row('011').textContent).toContain('Libre');
  expect(row('012').textContent).toContain('OccupéeFatimé');
  expect(row('013').textContent).toContain('Départ en retardIssa');
  expect(row('014').textContent).toContain("Arrivée aujourd’huiAwa");
  // Booked for later: free tonight, whatever the status kept by the server
  expect(row('015').textContent).toContain('Libre');
  expect(row('016').textContent).toContain('Hors service');
  expect(row('017').textContent).toContain('Libre');
  expect(screen.getByRole('button', { name: 'Libres 3' })).toBeTruthy();
  expect(screen.getByText(/^1 client attendu aujourd’hui n’a pas encore de chambre/)).toBeTruthy();
});

test('each room offers only what is possible', async () => {
  await open();
  expect(actions('011')).toEqual(['Nouvelle réservation', 'Modifier la chambre', 'Mettre hors service', 'Supprimer la chambre']);
  expect(actions('012')).toEqual(['Voir la réservation', 'Modifier la chambre']);
  expect(actions('014')).toEqual(['Voir la réservation', 'Modifier la chambre', 'Mettre hors service']);
  expect(actions('016')[0]).toBe('Remettre en service');
  fireEvent.click(row('012'));
  fireEvent.click(screen.getByText('Voir la réservation'));
  expect(mockNavigate).toHaveBeenCalledWith('/reservations?action=open&bookingId=20');
});

test('reception can close a room, not change or delete it', async () => {
  mockIsAdmin = false;
  await open();
  expect(screen.queryByText('Ajouter une chambre')).toBeNull();
  expect(actions('011')).toEqual(['Nouvelle réservation', 'Mettre hors service']);
});

test('closing a room names the clients already expected there', async () => {
  api.setRoomInService.mockResolvedValue({});
  await open();
  fireEvent.click(row('015'));
  fireEvent.click(screen.getByText('Mettre hors service'));
  const question = screen.getByRole('alertdialog');
  expect(question.textContent).toContain('Zara');
  await act(async () => { fireEvent.click(within(question).getByText('Mettre hors service')); });
  expect(api.setRoomInService).toHaveBeenCalledWith(5, false);
});

test('a room with bookings cannot be deleted', async () => {
  await open();
  fireEvent.click(row('015'));
  fireEvent.click(screen.getByText('Supprimer la chambre'));
  expect(screen.getByRole('alertdialog').textContent).toContain('ne peut pas être supprimée');
  expect(screen.queryByText('Supprimer')).toBeNull();
});

test('the server refusal is shown in the window', async () => {
  api.createRoom.mockRejectedValue({ response: { data: 'La chambre 011 existe déjà.' } });
  await open();
  fireEvent.click(screen.getByText('Ajouter une chambre'));
  await screen.findByRole('option', { name: /Deluxe/ });
  fireEvent.click(screen.getByText('Ajouter la chambre'));
  expect(screen.getByText('Entrez le numéro de la chambre')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Numéro'), { target: { value: ' 011 ' } });
  fireEvent.change(screen.getByLabelText('Type de chambre'), { target: { value: '1' } });
  await act(async () => { fireEvent.click(screen.getByText('Ajouter la chambre')); });
  expect(api.createRoom).toHaveBeenCalledWith({ number: '011', roomTypeId: 1 });
  expect(screen.getByRole('alert').textContent).toBe('La chambre 011 existe déjà.');
});
