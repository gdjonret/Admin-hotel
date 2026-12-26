// What happens in a room today, from its bookings.
import { GOOD, LATE, QUIET, TODAY } from '../../lib/statusColors';
import { stayText } from '../reservations/bookings';

export const ALL = 'Toutes';
export const FREE = 'Libres';
export const OCCUPIED = 'Occupées';
export const EXPECTED = 'Attendues';
export const CLOSED = 'Hors service';
export const GROUPS = [ALL, FREE, OCCUPIED, EXPECTED, CLOSED];

export const dayText = (day, today) => stayText([day, day], today);

const isComing = (booking, today) => ['CONFIRMED', 'PENDING'].includes(booking.status) && booking.checkOutDate > today;
const byArrival = (a, b) => (a.checkInDate < b.checkInDate ? -1 : 1);

/** booking: the guest inside or expected today; upcoming: the ones after. */
export const roomDay = (room, bookings, today) => {
  const mine = bookings.filter((booking) => booking.roomId === room.id);
  const coming = mine.filter((booking) => isComing(booking, today)).sort(byArrival);
  const inside = mine.find((booking) => booking.status === 'CHECKED_IN');
  const state = (group, label, color, booking = null) => ({
    group, label, color, booking, upcoming: coming.filter((item) => item !== booking)
  });

  if (inside) {
    if (inside.checkOutDate < today) return state(OCCUPIED, 'Départ en retard', LATE, inside);
    if (inside.checkOutDate === today) return state(OCCUPIED, "Départ aujourd’hui", TODAY, inside);
    return state(OCCUPIED, 'Occupée', GOOD, inside);
  }
  if (room.status === 'Maintenance') return state(CLOSED, 'Hors service', QUIET);
  const [first] = coming;
  if (first && first.checkInDate < today) return state(EXPECTED, 'Arrivée en retard', LATE, first);
  if (first && first.checkInDate === today) return state(EXPECTED, "Arrivée aujourd’hui", TODAY, first);
  return state(FREE, 'Libre', QUIET);
};

export const guestText = ({ booking }, today) => {
  if (!booking) return '';
  const { guestName, checkOutDate } = booking;
  if (checkOutDate < today) return `${guestName}, prévu le ${dayText(checkOutDate, today)}`;
  return checkOutDate === today ? guestName : `${guestName}, jusqu’au ${dayText(checkOutDate, today)}`;
};

export const nextText = ({ upcoming: [next] }, today) => {
  if (!next) return '';
  return next.checkInDate === today ? "Aujourd’hui" : dayText(next.checkInDate, today);
};

/** Guests expected by today who have no room yet: they will need a free one. */
export const withoutRoom = (bookings, today) =>
  bookings.filter((booking) => !booking.roomId && isComing(booking, today) && booking.checkInDate <= today).length;
