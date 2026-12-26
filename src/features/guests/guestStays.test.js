import { COMING, HERE, OWING, byGuest, byStanding, inGroup, matches, standing } from './guestStays';

const today = '2026-12-25';
const guest = (id, email, extra) => ({ id, firstName: 'Client', lastName: String(id), email, phone: '+23566000001', ...extra });
const stay = (guestEmail, status, checkInDate, checkOutDate, extra) => ({ guestEmail, status, checkInDate, checkOutDate, totalPrice: 50000, amountPaid: 0, ...extra });
const of = (who, ...bookings) => standing(who, byGuest(bookings), today);

test('only a stay that has begun is owed', () => {
  const paul = guest(1, 'paul@example.test');
  expect(of(paul, stay('Paul@example.test', 'CONFIRMED', '2026-12-30', '2027-01-02')).due).toBe(0);
  expect(of(paul, stay('paul@example.test', 'CHECKED_IN', '2026-12-24', '2026-12-28', { amountPaid: 20000 })).due).toBe(30000);
  expect(of(paul, stay('paul@example.test', 'NO_SHOW', '2026-12-20', '2026-12-21')).due).toBe(0);
});

test('a client who never came has no stay, and an old visit is kept', () => {
  expect(of(guest(1, 'a@example.test', { visits: 1 }))).toMatchObject({ stays: 0, label: "N’a pas encore séjourné", isActive: false });
  expect(of(guest(1, 'a@example.test', { lastStayDate: '2025-03-01' })).label).toBe('Dernier séjour le 1er mars 2025');
});

test('the clients in the hotel come first, then the next arrivals, then the latest stays', () => {
  const guests = ['old', 'later', 'recent', 'soon', 'here'].map((name, id) => guest(id, name));
  const stays = byGuest([
    stay('old', 'CHECKED_OUT', '2026-01-01', '2026-01-02'), stay('recent', 'CHECKED_OUT', '2026-12-01', '2026-12-02'),
    stay('soon', 'CONFIRMED', '2026-12-25', '2026-12-27'), stay('later', 'PENDING', '2027-02-11', '2027-02-13'),
    stay('here', 'CHECKED_IN', '2026-12-20', '2026-12-26', { roomNumber: '011' }), stay('here', 'CONFIRMED', '2027-03-01', '2027-03-02')
  ]);
  const rows = guests.map((item) => ({ guest: item, standing: standing(item, stays, today) })).sort(byStanding);
  expect(rows.map((row) => row.guest.email)).toEqual(['here', 'soon', 'later', 'recent', 'old']);
  expect(rows.filter((row) => inGroup(row, HERE))).toHaveLength(1);
  expect(rows.filter((row) => inGroup(row, COMING))).toHaveLength(2);
  expect(rows.filter((row) => inGroup(row, OWING))).toHaveLength(3);
  expect(rows[2].standing.label).toBe('À confirmer, 11 février 2027');
});

test('the search ignores accents and reads a phone number', () => {
  const nadia = guest(1, 'nadia@example.test', { firstName: 'Nadia', lastName: 'Cissé', phone: '+223 70 00 00 09' });
  expect(matches(nadia, 'cisse')).toBe(true);
  expect(matches(nadia, '7000 0009')).toBe(true);
  expect(matches(nadia, 'paul')).toBe(false);
});
