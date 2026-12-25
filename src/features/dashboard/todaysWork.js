// Turns what the server sends into the day's work, following the hotel's booking rules.
import { roomLabel } from './dashboardText';

export const hasArrived = (arrival) => ['CHECKED_IN', 'CHECKED_OUT'].includes(arrival.status);
export const hasLeft = (departure) => departure.status === 'CHECKED_OUT';

/** Late by at least a day, or past today's departure time according to the alerts. */
export const isLate = (departure, alerts) =>
  !hasLeft(departure) && (
    departure.daysLate > 0 ||
    alerts.some((alert) => alert.type === 'overdue_checkout' && alert.bookingId === departure.id)
  );

const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;

const departureRow = (guest, alerts) => {
  const row = { guest, key: `departure-${guest.id}`, movement: 'Départ' };
  if (hasLeft(guest)) return { ...row, rank: 9, tone: 'done', status: 'Départ effectué' };
  if (isLate(guest, alerts)) {
    const days = guest.daysLate > 0 ? ` de ${plural(guest.daysLate, 'jour')}` : '';
    return { ...row, rank: 0, tone: 'late', status: `En retard${days}`, action: 'checkout' };
  }
  const time = guest.checkOutTime?.substring(0, 5);
  return { ...row, rank: 1, tone: 'soon', status: time ? `Avant ${time}` : 'Prévu', action: 'checkout' };
};

const arrivalRow = (guest, departures) => {
  const row = {
    guest,
    key: `arrival-${guest.id}`,
    movement: guest.nights > 0 ? `Arrivée, ${plural(guest.nights, 'nuit')}` : 'Arrivée'
  };
  if (hasArrived(guest)) return { ...row, rank: 9, tone: 'done', status: 'Arrivée effectuée' };
  // The server refuses the check-in of a booking that has not been confirmed
  if (guest.status === 'PENDING') {
    return { ...row, rank: 2, tone: 'soon', status: 'À confirmer', action: 'confirm' };
  }
  // The check-in window asks for a room first
  if (roomLabel(guest.roomNumber) === 'Non assignée') {
    return { ...row, rank: 2, tone: 'soon', status: 'Chambre à attribuer', action: 'checkin' };
  }
  // The check-in is refused until the previous guest has left, or another room is chosen
  const roomInUse = departures.some(
    (departure) => !hasLeft(departure) && String(departure.roomNumber) === String(guest.roomNumber)
  );
  return roomInUse
    ? { ...row, rank: 2, tone: 'soon', status: 'Chambre encore occupée', action: 'checkin' }
    : { ...row, rank: 2, tone: 'expected', status: 'Attendue', action: 'checkin' };
};

/** One row per movement: late departures, departures, arrivals, then what is already done. */
export const movementsOf = (arrivals, departures, alerts) =>
  [
    ...departures.map((guest) => departureRow(guest, alerts)),
    ...arrivals.map((guest) => arrivalRow(guest, departures))
  ].sort((a, b) => a.rank - b.rank);

/** Alerts, without those that repeat a guest who already has a row with a button. */
export const tasksFrom = (alerts, arrivals, departures) => {
  const listed = {
    checkin_required: arrivals.filter((guest) => !hasArrived(guest)).map((guest) => guest.id),
    overdue_checkout: departures.filter((guest) => !hasLeft(guest)).map((guest) => guest.id)
  };
  return alerts.filter((alert) => !listed[alert.type]?.includes(alert.bookingId));
};
