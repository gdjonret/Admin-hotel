import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import http from '../../api/http';
import * as api from '../../api/reservations';
import { createBookingFromPublicForm } from '../../api/bookings';
import { addDaysYmd, todayYmdTZ } from '../../lib/dates';
import AddReservationModal from './components/modals/AddReservationModal';
import CheckInConfirmModal from './components/modals/CheckInConfirmModal';
import CheckOutConfirmModal from './components/modals/CheckOutConfirmModal';
import EditReservationModal from './components/modals/EditReservationModal';
import PaymentHistoryModal from './components/modals/PaymentHistoryModal';
import ReceiptModal from './components/modals/ReceiptModal';
import ViewReservationModal from './components/modals/ViewReservationModal';
import { invoiceOf } from './bookings';

let mockIsAdmin = true;
const mockRooms = [
  { id: 1, number: '011', type: 'Deluxe Room', roomTypeId: 1, price: 25000 },
  { id: 2, number: '012', type: 'Deluxe Room', roomTypeId: 1, price: 25000 },
  { id: 3, number: '022', type: 'STANDARD SINGLE ', roomTypeId: 2, price: 20000 }
];
jest.mock('../../api/http', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('../../api/reservations');
jest.mock('../../api/bookings', () => ({ createBookingFromPublicForm: jest.fn() }));
jest.mock('../../utils/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('../../hooks/useRole', () => ({ useRole: () => ({ isAdmin: mockIsAdmin }) }));
jest.mock('../../context/RoomContext', () => ({ useRooms: () => ({
  rooms: mockRooms,
  getRoomTypes: () => [mockRooms[0], mockRooms[2]],
  getRoomPrice: (type) => mockRooms.find((room) => room.type === type)?.price || 0
}) }));
const mockTaxes = (rate, nights, extras = 0) => ({ taxes: [], totalTaxes: 0, grandTotal: rate * nights + extras });
jest.mock('../../hooks/useTaxCalculation', () => ({ useTaxCalculation: () => ({ calculateTaxes: mockTaxes }) }));

const today = todayYmdTZ('Africa/Ndjamena');
const day = (n) => addDaysYmd(today, n);
const booking = {
  id: 7, reference: 'R7', bookingReference: 'R7', status: 'CONFIRMED', guestName: 'Omar', email: 'omar@exemple.com', phone: '+23566000006',
  roomType: 'Deluxe Room', roomTypeId: 1, roomNumber: '011', pricePerNight: 25000, totalPrice: 75000, amountPaid: 25000,
  checkInDate: today, checkOutDate: day(3), checkIn: today, checkOut: day(3), guests: { adults: 1, kids: 0 }
};
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name, inside = screen) => fireEvent.click(inside.getByRole('button', { name }));
const question = () => within(screen.getByRole('alertdialog'));

beforeEach(() => {
  jest.clearAllMocks();
  mockIsAdmin = true;
  http.get.mockResolvedValue({ data: mockRooms });
  http.post.mockResolvedValue({ data: {} });
});

const openArrival = async (reservation = booking) => {
  const onConfirm = jest.fn().mockResolvedValue();
  render(<CheckInConfirmModal reservation={reservation} onConfirm={onConfirm} onClose={jest.fn()} />);
  await act(async () => {});
  return onConfirm;
};

test('an arrival needs a time, then asks before it records the payment', async () => {
  const onConfirm = await openArrival();
  click("Enregistrer l’arrivée");
  expect(screen.getByText("Entrez l’heure d’arrivée")).toBeTruthy();
  type('Heures', '14'); type('Minutes', '5');
  click('Tout payer');
  click("Enregistrer l’arrivée");
  expect(onConfirm).not.toHaveBeenCalled();
  click('Confirmer', question());
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({
    checkInTime: '14:05', roomNumber: '011', actualNights: 3, updatedTotalPrice: 75000, amountPaid: 75000, paymentStatus: 'PAID', paymentMethod: 'Cash'
  })));
  await act(async () => {});
});

test('an arrival never records more than what is left', async () => {
  const onConfirm = await openArrival();
  type('Heures', '14'); type('Minutes', '00');
  click('Une partie');
  type('Montant (FCFA)', '60 000');
  click("Enregistrer l’arrivée");
  expect(screen.getByText(/dépasse le reste à payer/)).toBeTruthy();
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(onConfirm).not.toHaveBeenCalled();
});

test('a better room keeps the agreed price unless told otherwise', async () => {
  const onConfirm = await openArrival({ ...booking, roomType: 'STANDARD SINGLE ', roomTypeId: 2, roomNumber: '022', pricePerNight: 20000, totalPrice: 60000, amountPaid: 0 });
  click('Surclasser');
  fireEvent.click(screen.getByRole('radio', { name: /012/ }));
  type('Heures', '14'); type('Minutes', '00');
  click("Enregistrer l’arrivée");
  expect(screen.getByText(/Attribuez d’abord la chambre 012/)).toBeTruthy();
  click('Attribuer la chambre 012');
  await waitFor(() => expect(http.post).toHaveBeenCalledWith('/api/admin/bookings/7/upgrade-room', { roomId: 2 }));
  fireEvent.click(await screen.findByRole('radio', { name: /Prix de la nouvelle chambre/ }));
  expect(screen.getAllByText(/^75.000 FCFA$/).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole('radio', { name: /Garder le prix convenu/ }));
  click("Enregistrer l’arrivée");
  click('Continuer sans paiement', question());
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({
    roomNumber: '012', updatedTotalPrice: 60000, upgradePriceChoice: 'KEEP_AGREED', amountPaid: 0, paymentStatus: 'PENDING'
  })));
  await act(async () => {});
});

const openDeparture = (change = {}) => {
  const onConfirm = jest.fn().mockResolvedValue();
  const charges = JSON.stringify([{ label: 'Petit-déjeuner', amount: 5000, category: 'RESTAURANT' }]);
  render(<CheckOutConfirmModal onConfirm={onConfirm} onClose={jest.fn()}
    reservation={{ ...booking, status: 'CHECKED_IN', checkInDate: day(-2), checkOutDate: day(4), amountPaid: 0, chargesJson: charges, ...change }} />);
  type('Heures', '11'); type('Minutes', '00');
  return onConfirm;
};

test('an early departure bills the whole booking, or the real stay when chosen', async () => {
  const onConfirm = openDeparture();
  expect(screen.getByText('Départ 4 nuits plus tôt')).toBeTruthy();
  expect(screen.getAllByText(/^155.000 FCFA$/).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole('radio', { name: /séjour réel, 2 nuits/ }));
  click('Tout payer');
  click('Enregistrer le départ');
  click('Confirmer', question());
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({
    billingMethod: 'actual', actualNights: 2, finalTotalPrice: 55000, amountPaid: 55000, paymentStatus: 'PAID', checkOutTime: '11:00'
  })));
  expect(JSON.parse(onConfirm.mock.calls[0][0].chargesJson)).toEqual([{ label: 'Petit-déjeuner', amount: 5000, category: 'RESTAURANT' }]);
  await act(async () => {});
});

test('charges added at departure need a description and are billed', async () => {
  const onConfirm = openDeparture({ checkOutDate: today });
  click('Ajouter');
  type('Montant des frais (FCFA)', '3000');
  click('Enregistrer le départ');
  expect(screen.getByText('Écrivez à quoi correspond ce montant')).toBeTruthy();
  type('Description des frais', 'Minibar');
  click('Enregistrer le départ');
  click('Continuer sans paiement', question());
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ billingMethod: 'reserved', finalTotalPrice: 58000 })));
  expect(JSON.parse(onConfirm.mock.calls[0][0].chargesJson)[1]).toEqual({ label: 'Minibar', amount: 3000 });
  await act(async () => {});
});

test('a late departure bills the nights really spent, and only administrators give a discount', () => {
  mockIsAdmin = false;
  openDeparture({ checkOutDate: day(-1) });
  expect(screen.getByText('2 nuits × 25 000')).toBeTruthy();
  expect(screen.queryByLabelText(/^Réduction/)).toBeNull();
});

test.each([
  ['late', day(-1), 1, 25000],
  ['early', day(-4), 4, 100000]
])('a guest who came %s pays from the real arrival', async (_, actualCheckInDate, nights, total) => {
  const onConfirm = openDeparture({ checkOutDate: today, actualCheckInDate, chargesJson: null });
  click('Tout payer');
  click('Enregistrer le départ');
  click('Confirmer', question());
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ actualNights: nights, finalTotalPrice: total, amountPaid: total })));
  await act(async () => {});
});

test('the staff note is sent, and read in the details but not on the receipt', async () => {
  const onConfirm = openDeparture({ checkOutDate: today });
  click(/Ajouter une note interne/);
  type('Note interne', 'Télécommande manquante');
  click('Enregistrer le départ');
  click('Continuer sans paiement', question());
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ internalNotes: 'Télécommande manquante' })));
  await act(async () => {});
  cleanup();

  const left = { ...booking, status: 'CHECKED_OUT', internalNotes: 'Télécommande manquante' };
  render(<ReceiptModal reservation={left} onClose={jest.fn()} />);
  expect(screen.queryByText('Télécommande manquante')).toBeNull();
  cleanup();
  render(<ViewReservationModal reservation={left} onClose={jest.fn()} />);
  expect(screen.getByText('Télécommande manquante')).toBeTruthy();
});

test('a discount is taken off what the guest pays', async () => {
  const onConfirm = openDeparture({ checkOutDate: today });
  type('Réduction (FCFA) (facultatif)', '1000');
  click('Tout payer');
  click('Enregistrer le départ');
  click('Confirmer', question());
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ finalTotalPrice: 54000, amountPaid: 54000, paymentStatus: 'PAID' })));
  await act(async () => {});
});

test('a discount that goes below what is already paid is explained', () => {
  const onConfirm = openDeparture({ checkOutDate: today, amountPaid: 55000 });
  type('Réduction (FCFA) (facultatif)', '1000');
  click('Enregistrer le départ');
  expect(screen.getByRole('alert').textContent).toMatch(/a déjà payé 55.000.FCFA/);
  expect(onConfirm).not.toHaveBeenCalled();
});

test('a new booking says what is missing, next to each field', async () => {
  render(<AddReservationModal onClose={jest.fn()} onSubmitSuccess={jest.fn()} />);
  click('Créer la réservation');
  ['Entrez le prénom', 'Entrez une adresse e-mail complète', "Choisissez la date d’arrivée", 'Choisissez un type de chambre']
    .forEach((text) => expect(screen.getByText(text)).toBeTruthy());
  expect(createBookingFromPublicForm).not.toHaveBeenCalled();
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Prénom')));
});

test('changing the type of room releases the room', async () => {
  http.get.mockResolvedValue({ data: [{ name: 'Deluxe Room', active: true }, { name: 'STANDARD SINGLE ', active: true }] });
  const onSave = jest.fn().mockResolvedValue();
  render(<EditReservationModal reservation={booking} onClose={jest.fn()} onSave={onSave} onAssignRoom={jest.fn()} />);
  await screen.findByRole('option', { name: 'Chambre Standard' });
  type('Type de chambre', 'STANDARD SINGLE ');
  click('Enregistrer');
  await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ roomType: 'STANDARD SINGLE ', roomNumber: null })));
  await act(async () => {});
});

test('after the arrival the dates and the room are locked', async () => {
  render(<EditReservationModal reservation={{ ...booking, status: 'CHECKED_IN' }} onClose={jest.fn()} onSave={jest.fn()} onAssignRoom={jest.fn()} />);
  await act(async () => {});
  ['Arrivée', 'Départ', 'Type de chambre'].forEach((label) => expect(screen.getByLabelText(label).disabled).toBe(true));
  expect(screen.queryByRole('button', { name: 'Changer' })).toBeNull();
  expect(screen.getByLabelText('Nom complet').disabled).toBe(false);
});

test('payments: no more than what is left, and a question before deleting', async () => {
  api.fetchReservationById.mockResolvedValue(booking);
  api.getPayments.mockResolvedValue([{ id: 3, amount: 25000, paymentMethod: 'Cash', createdAt: new Date().toISOString() }]);
  render(<PaymentHistoryModal reservation={booking} onClose={jest.fn()} onRefresh={jest.fn()} />);
  await screen.findByText('Nouveau paiement');
  type('Montant (FCFA)', '50001');
  click('Enregistrer le paiement');
  expect(screen.getByText(/dépasse le reste à payer/)).toBeTruthy();
  expect(api.recordPayment).not.toHaveBeenCalled();
  type('Montant (FCFA)', '50000');
  click('Enregistrer le paiement');
  await waitFor(() => expect(api.recordPayment).toHaveBeenCalledWith(7, expect.objectContaining({ amount: 50000, paymentMethod: 'Cash' })));
  await act(async () => {});
  click(/^Supprimer le paiement/);
  expect(api.deletePayment).not.toHaveBeenCalled();
  click('Supprimer le paiement', question());
  await waitFor(() => expect(api.deletePayment).toHaveBeenCalledWith(7, 3));
  await act(async () => {});
});

test('the lines of a bill always add up to its total', () => {
  const amounts = (rows) => rows.map(([name, text]) => [name, Number(text.replace(/[^\d-]/g, ''))]);
  const stay = { ...booking, status: 'CHECKED_OUT', actualNights: 3, totalPrice: 87000, chargesJson: '[{"label":"Minibar","amount":2000}]' };
  const { rows, left } = invoiceOf(stay, mockTaxes, () => 0);
  expect(amounts(rows).map(([, amount]) => amount)).toEqual([75000, 2000, 10000]);
  expect(rows[2][0]).toBe('Autres frais');
  expect(left).toBe(62000);
});

test('what has to be done with the guest is never ticked in advance, and never blocks', async () => {
  await openArrival();
  const boxes = screen.getAllByRole('checkbox');
  expect(boxes).toHaveLength(3);
  expect(boxes.every((box) => !box.checked)).toBe(true);
});
