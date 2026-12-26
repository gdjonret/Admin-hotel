import { canRestore, extraNightsOf, invoiceOf, lateText, chargesOf, matches, nightsText, rowsFor, statusOf, stayText, tabFromLink, tabOf, totalOf } from './bookings';

const today = '2026-12-25';
const booking = (id, status, checkInDate, checkOutDate, more = {}) => ({ id, status, checkInDate, checkOutDate, guestName: `Client ${id}`, ...more });

test('late guests come first, then today, guests staying, bookings to confirm and upcoming', () => {
  const list = [
    booking(1, 'CONFIRMED', '2026-12-30', '2026-12-31'),
    booking(2, 'PENDING', '2027-01-03', '2027-01-05'),
    booking(3, 'CHECKED_IN', '2026-12-23', '2026-12-29'),
    booking(4, 'CONFIRMED', '2026-12-25', '2026-12-26'),
    booking(5, 'CHECKED_IN', '2026-12-20', '2026-12-24'),
    booking(6, 'CONFIRMED', '2026-12-24', '2026-12-27'),
    booking(7, 'CHECKED_IN', '2026-12-20', '2026-12-25'),
    booking(8, 'PENDING', '2026-12-25', '2026-12-26'),
    booking(9, 'CHECKED_OUT', '2026-12-20', '2026-12-22'),
    booking(10, 'CANCELLED', '2026-12-20', '2026-12-22')
  ];
  expect(rowsFor(list, 'all', '', today).map(({ id }) => id)).toEqual([5, 6, 4, 7, 8, 3, 2, 1]);
  expect(statusOf(list[4], today).label).toBe('Départ en retard');
  expect(statusOf(list[5], today).label).toBe('Arrivée en retard');
});

test('every status and every old link has a list', () => {
  expect(['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW'].map((status) => tabOf({ status })))
    .toEqual(['all', 'all', 'all', 'past', 'cancelled', 'cancelled']);
  expect(['Pending', 'arrivals', 'in-house', 'past', 'cancelled', null].map(tabFromLink))
    .toEqual(['all', 'all', 'all', 'past', 'cancelled', 'all']);
});

test('the search looks in every list, by name, phone, reference or room', () => {
  const past = booking(1, 'CHECKED_OUT', '2026-12-01', '2026-12-02',
    { guestName: 'Éric Tchamba', guestPhone: '+235 66 42 51 69', bookingReference: 'HLP261201-AB12', roomNumber: '014' });
  ['eric', 'TCHAMBA', '6642 51', 'ab12', '014'].forEach((text) => expect(matches(past, text)).toBe(true));
  ['paul', '14', '99999'].forEach((text) => expect(matches(past, text)).toBe(false));
  expect(rowsFor([past], 'all', 'éric', today)).toHaveLength(1);
});

test('stays are written in French, with the year when it is another one', () => {
  expect(stayText(['2026-12-24', '2026-12-27'], today)).toBe('24 – 27 décembre');
  expect(stayText(['2026-12-28', '2027-01-01'], today)).toBe('28 décembre – 1er janvier');
  expect(stayText(['2027-02-10', '2027-02-12'], today)).toBe('10 – 12 février 2027');
  expect(nightsText(['2026-12-24', '2026-12-25'])).toBe('1 nuit');
});

test('the total keeps the agreed price and the charges once the guest has arrived', () => {
  const taxes = (rate, nights) => ({ grandTotal: rate * nights * 1.1 });
  const stay = { checkInDate: '2026-12-24', checkOutDate: '2026-12-26', pricePerNight: 20000, totalPrice: 45000 };
  expect(totalOf({ ...stay, status: 'CONFIRMED' }, taxes, () => 0)).toBeCloseTo(44000);
  expect(totalOf({ ...stay, status: 'CHECKED_IN' }, taxes, () => 0)).toBe(45000);
  expect(chargesOf({ chargesJson: '[{"label":"Dîner","amount":5000}]' })).toHaveLength(1);
  expect(chargesOf({ chargesJson: 'broken' })).toEqual([]);
});

test('an absent guest can be restored for 24 hours only', () => {
  const now = Date.parse('2026-12-25T12:00:00Z');
  const absent = (cancelledAt) => canRestore({ status: 'NO_SHOW', cancelledAt }, now);
  expect(absent('2026-12-24T12:30:00Z')).toBe(true);
  expect(absent('2026-12-24T11:30:00Z')).toBe(false);
});

test('a guest late to leave owes the nights really spent, as in the departure window', () => {
  const taxes = (rate, nights, extras) => ({ taxes: [], grandTotal: rate * nights + extras });
  const late = { ...booking(1, 'CHECKED_IN', '2026-12-20', '2026-12-24'), pricePerNight: 20000, totalPrice: 85000,
    chargesJson: '[{"label":"Dîner","amount":5000}]' };
  expect(extraNightsOf(late, today)).toBe(1);
  expect(totalOf(late, taxes, () => 0)).toBe(85000);
  expect(totalOf(late, taxes, () => 0, today)).toBe(105000);
  expect(invoiceOf(late, taxes, () => 0, today).rows).toHaveLength(2);
  expect(lateText('2026-12-24', today)).toBe('Prévu le 24 décembre. 1 nuit de plus est comptée.');
  expect(totalOf({ ...late, checkOutDate: today }, taxes, () => 0, today)).toBe(85000);
});
