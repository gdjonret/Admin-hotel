// Turns what the server sends into the day's work, following the hotel's booking rules.
import { nightsBetweenYmd } from '../../lib/dates';
import { countNights, extraNightsOf, stayOf, stayText } from '../reservations/bookings';
import { hasRoom } from './dashboardText';

export const hasArrived = (arrival) => ['CHECKED_IN', 'CHECKED_OUT'].includes(arrival.status);
export const hasLeft = (departure) => departure.status === 'CHECKED_OUT';

/** Late by at least a day, or past today's departure time according to the alerts. */
export const isLate = (departure, alerts) =>
  !hasLeft(departure) && (
    departure.daysLate > 0 ||
    alerts.some((alert) => alert.type === 'overdue_checkout' && alert.bookingId === departure.id)
  );

/** The server's list does not say since when a guest is awaited: the booking does. */
export const withDelay = (arrivals, bookings, today) => arrivals.map((guest) => {
  const booking = bookings.find((item) => item.id === guest.id);
  return { ...guest, daysLate: booking ? nightsBetweenYmd(booking.checkInDate, today) : 0 };
});

export const isLateArrival = (arrival) => !hasArrived(arrival) && arrival.daysLate > 0;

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
  const late = isLateArrival(guest);
  // The server refuses the check-in of a booking that has not been confirmed
  if (guest.status === 'PENDING') {
    return { ...row, rank: late ? 0 : 2, tone: late ? 'late' : 'soon', status: 'À confirmer', action: 'confirm' };
  }
  if (late) return { ...row, rank: 0, tone: 'late', status: `En retard de ${plural(guest.daysLate, 'jour')}`, action: 'checkin' };
  // The check-in window asks for a room first
  if (!hasRoom(guest.roomNumber)) {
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

/** One row per movement: late guests, departures, arrivals, then what is already done. */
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

const MONTH = 30 * 86400000;

/** Guests who still owe money: those in the hotel, and those who left in the last 30 days. */
export const balancesFrom = (bookings, today, totalFor, now = Date.now()) => bookings
  .filter(({ status, checkedOutAt }) => status === 'CHECKED_IN'
    || (status === 'CHECKED_OUT' && now - new Date(checkedOutAt).getTime() <= MONTH))
  .map((booking) => {
    const extra = extraNightsOf(booking, today);
    const left = stayOf(booking)[1];
    return {
      id: booking.id,
      name: booking.guestName || 'Client',
      detail: booking.status === 'CHECKED_OUT'
        ? `Départ le ${stayText([left, left], today)}`
        : [hasRoom(booking.roomNumber) && `Chambre ${booking.roomNumber}`, extra > 0 && `${countNights(extra)} de plus`].filter(Boolean).join(', '),
      amount: Math.round(totalFor(booking) - Number(booking.amountPaid || 0)),
      order: booking.status === 'CHECKED_OUT' ? `1 ${left}` : `0 ${booking.checkOutDate}`
    };
  })
  .filter(({ amount }) => amount > 0)
  .sort((a, b) => (a.order < b.order ? -1 : 1));

/** The same list from the alerts, when the bookings could not be loaded. */
export const balancesFromAlerts = (alerts) => alerts.filter(isBalance).map(({ bookingId, message, amount }) => ({
  id: bookingId, name: message?.match(/^(.+) \(/)?.[1] || 'Client', detail: '', amount: Number(amount)
}));

export const isBalance = (alert) => alert.type === 'payment_pending' && alert.amount != null && Boolean(alert.bookingId);
