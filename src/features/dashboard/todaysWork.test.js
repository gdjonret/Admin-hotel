import { hasArrived, hasLeft, isLate, movementsOf, tasksFrom } from './todaysWork';

const arrivals = [{ id: 1, status: 'CHECKED_IN' }, { id: 2, status: 'CONFIRMED' }];
const departures = [{ id: 3, status: 'CHECKED_IN', daysLate: 0 }, { id: 4, status: 'CHECKED_OUT', daysLate: 0 }];
const alerts = [
  { id: 'a', type: 'checkin_required', bookingId: 2 },
  { id: 'b', type: 'overdue_checkout', bookingId: 3 },
  { id: 'c', type: 'payment_pending', bookingId: 3 },
  { id: 'd', type: 'room_assignment' }
];
const arrival = (changes) =>
  movementsOf([{ id: 1, status: 'CONFIRMED', roomNumber: '4', nights: 1, ...changes }], [], [])[0];

test('an alert is left out only when the guest has a row with a button', () => {
  expect(tasksFrom(alerts, arrivals, departures).map((t) => t.id)).toEqual(['c', 'd']);
});

test('no alert is lost when the arrivals and departures could not be loaded', () => {
  expect(tasksFrom(alerts, [], [])).toEqual(alerts);
});

test('a guest still in the room has arrived but not left', () => {
  expect(hasArrived({ status: 'CHECKED_IN' })).toBe(true);
  expect(hasLeft({ status: 'CHECKED_IN' })).toBe(false);
});

test('a departure is late after its time or its day, never once the guest has left', () => {
  expect(isLate(departures[0], alerts)).toBe(true);
  expect(isLate(departures[0], [])).toBe(false);
  expect(isLate({ id: 9, status: 'CHECKED_IN', daysLate: 2 }, [])).toBe(true);
  expect(isLate(departures[1], alerts)).toBe(false);
});

test('late departures come first, then departures, arrivals, and what is done', () => {
  const rows = movementsOf(arrivals, [
    departures[1],
    { id: 5, status: 'CHECKED_IN', daysLate: 0, checkOutTime: '12:00' },
    { id: 6, status: 'CHECKED_IN', daysLate: 2 }
  ], []);
  expect(rows.map((row) => [row.guest.id, row.status, row.action])).toEqual([
    [6, 'En retard de 2 jours', 'checkout'],
    [5, 'Avant 12:00', 'checkout'],
    [2, 'Chambre à attribuer', 'checkin'],
    [4, 'Départ effectué', undefined],
    [1, 'Arrivée effectuée', undefined]
  ]);
});

test('a booking that is not confirmed is never offered a check-in', () => {
  expect(arrival({ status: 'PENDING' })).toMatchObject({ status: 'À confirmer', action: 'confirm' });
  expect(arrival({ status: 'PENDING', roomNumber: 'Non assignée' }).action).toBe('confirm');
});

test('an arrival says when its room is missing or still in use', () => {
  expect(arrival().status).toBe('Attendue');
  expect(arrival({ roomNumber: 'Non assignée' }).status).toBe('Chambre à attribuer');
  const next = { id: 1, status: 'CONFIRMED', roomNumber: '4' };
  const statusWith = (status) =>
    movementsOf([next], [{ id: 2, status, roomNumber: '4' }], []).find((row) => row.guest.id === 1).status;
  expect(statusWith('CHECKED_IN')).toBe('Chambre encore occupée');
  expect(statusWith('CHECKED_OUT')).toBe('Attendue');
});
