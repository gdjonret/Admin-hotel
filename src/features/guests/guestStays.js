// Where each client stands today, from their bookings.
import { formatCountry } from '../../lib/formatters';
import { QUIET } from '../../lib/statusColors';
import { statusOf, stayOf, stayText } from '../reservations/bookings';

export const ALL = 'Tous';
export const HERE = "À l’hôtel";
export const COMING = 'À venir';
export const OWING = 'Solde à payer';
export const GROUPS = [ALL, HERE, COMING, OWING];

const key = (email) => String(email || '').trim().toLowerCase();
const dayText = (day, today) => stayText([day, day], today);
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export const nameOf = (guest) => `${guest.firstName || ''} ${guest.lastName || ''}`.trim() || 'Client';
export const placeOf = (guest) => [guest.city?.trim(), formatCountry(guest.country)].filter(Boolean).join(', ');

/** The bookings of each e-mail address. */
export const byGuest = (bookings) => bookings.reduce((all, booking) => {
  const email = key(booking.guestEmail);
  if (email) all.set(email, [...(all.get(email) || []), booking]);
  return all;
}, new Map());

/** Only a stay that has begun is owed. */
const owed = (booking, totalFor) => (['CHECKED_IN', 'CHECKED_OUT'].includes(booking.status)
  ? Math.max(0, totalFor(booking) - Number(booking.amountPaid || 0)) : 0);

const arrivalText = (booking, today) => {
  const { label } = statusOf(booking, today);
  if (booking.status === 'PENDING') return `${label}, ${dayText(booking.checkInDate, today)}`;
  return booking.checkInDate > today ? `Arrive le ${dayText(booking.checkInDate, today)}` : label;
};

/** rank and day put the clients in the hotel first, then the next arrivals, then the latest stays. */
export const standing = (guest, bookingsByGuest, today, totalFor = (booking) => Number(booking.totalPrice || 0)) => {
  const mine = [...(bookingsByGuest.get(key(guest.email)) || [])].sort((a, b) => compare(b.checkInDate, a.checkInDate));
  const done = mine.filter((booking) => booking.status === 'CHECKED_OUT');
  const inside = mine.find((booking) => booking.status === 'CHECKED_IN');
  const next = mine.filter((booking) => ['CONFIRMED', 'PENDING'].includes(booking.status)).pop();
  const shared = { bookings: mine, stays: done.length, due: mine.reduce((sum, booking) => sum + owed(booking, totalFor), 0), isActive: Boolean(inside || next) };

  if (inside) {
    const { label, color } = statusOf(inside, today);
    return { ...shared, group: HERE, label, color, room: inside.roomNumber, rank: 0, day: inside.checkOutDate };
  }
  if (next) {
    return { ...shared, group: COMING, label: arrivalText(next, today), color: statusOf(next, today).color, rank: 1, day: next.checkInDate };
  }
  const last = done.map((booking) => stayOf(booking)[1]).sort().pop() || guest.lastStayDate;
  return last
    ? { ...shared, group: null, label: `Dernier séjour le ${dayText(last, today)}`, color: QUIET, rank: 2, day: last }
    : { ...shared, group: null, label: "N’a pas encore séjourné", color: QUIET, rank: 3, day: '' };
};

export const byStanding = (a, b) => a.standing.rank - b.standing.rank
  || (a.standing.rank === 2 ? compare(b.standing.day, a.standing.day) : compare(a.standing.day, b.standing.day))
  || nameOf(a.guest).localeCompare(nameOf(b.guest), 'fr');

const plain = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const digits = (text) => String(text || '').replace(/\D/g, '');

export const matches = (guest, search) => {
  const words = plain(search);
  const number = digits(search);
  return plain(nameOf(guest)).includes(words) || plain(guest.email).includes(words)
    || (number.length >= 3 && !/[a-z]/.test(words) && digits(guest.phone).includes(number));
};

export const inGroup = ({ standing: { group, due } }, name) => name === ALL || (name === OWING ? due > 0 : group === name);
