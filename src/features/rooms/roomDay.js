// What happens in a room today, from its bookings.
import { stayText } from '../reservations/bookings';

export const ALL = 'Toutes';
export const FREE = 'Libres';
export const OCCUPIED = 'Occupées';
export const EXPECTED = 'Attendues';
export const CLOSED = 'Hors service';
export const GROUPS = [ALL, FREE, OCCUPIED, EXPECTED, CLOSED];

const RED = '#c8402f';
const AMBER = '#d9962b';
const BLUE = '#3f5f8a';
const GREEN = '#2d6a4f';
const GREY = '#8b9791';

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
    if (inside.checkOutDate < today) return state(OCCUPIED, 'Départ en retard', RED, inside);
    if (inside.checkOutDate === today) return state(OCCUPIED, "Départ aujourd'hui", AMBER, inside);
    return state(OCCUPIED, 'Occupée', BLUE, inside);
  }
  if (room.status === 'Maintenance') return state(CLOSED, 'Hors service', GREY);
  const [first] = coming;
  if (first && first.checkInDate < today) return state(EXPECTED, 'Arrivée en retard', RED, first);
  if (first && first.checkInDate === today) return state(EXPECTED, "Arrivée aujourd'hui", AMBER, first);
  return state(FREE, 'Libre', GREEN);
};

export const guestText = ({ booking }, today) => {
  if (!booking) return '';
  const { guestName, checkOutDate } = booking;
  if (checkOutDate < today) return `${guestName}, prévu le ${dayText(checkOutDate, today)}`;
  return checkOutDate === today ? guestName : `${guestName}, jusqu'au ${dayText(checkOutDate, today)}`;
};

export const nextText = ({ upcoming: [next] }, today) => {
  if (!next) return '';
  return next.checkInDate === today ? "Aujourd'hui" : dayText(next.checkInDate, today);
};

/** Guests expected by today who have no room yet: they will need a free one. */
export const withoutRoom = (bookings, today) =>
  bookings.filter((booking) => !booking.roomId && isComing(booking, today) && booking.checkInDate <= today).length;
