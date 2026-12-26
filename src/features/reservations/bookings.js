// Sorts and names the bookings for the Réservations page, following the hotel's rules.
import { nightsBetweenYmd } from '../../lib/dates';
import { formatFCFA, formatNumber } from '../../lib/formatters';
import { EXPECTED, GOOD, LATE, QUIET, TODAY } from '../../lib/statusColors';

export const CURRENT = 'all';
export const PAST = 'past';
export const CLOSED = 'cancelled';

export const TABS = [
  { id: CURRENT, label: 'En cours et à venir' },
  { id: PAST, label: 'Passées' },
  { id: CLOSED, label: 'Annulées', more: ' et absents' }
];

/** Which of the three lists a booking belongs to. */
export const tabOf = (booking) => {
  if (booking.status === 'CHECKED_OUT') return PAST;
  return ['CANCELLED', 'NO_SHOW'].includes(booking.status) ? CLOSED : CURRENT;
};

/** Older links carry the names of the eight former tabs. */
export const tabFromLink = (name) => ([PAST, CLOSED].includes(name) ? name : CURRENT);

/** One shape for a booking, whether it comes from the list or on its own. */
export const toBooking = (raw) => ({
  ...raw,
  reference: raw.bookingReference,
  checkIn: raw.checkInDate,
  checkOut: raw.checkOutDate,
  kids: raw.kids || 0,
  guests: { adults: raw.adults, kids: raw.kids || 0 },
  email: raw.guestEmail,
  phone: raw.guestPhone,
  amountPaid: raw.amountPaid || 0,
  roomPrice: raw.pricePerNight,
  specialRequest: raw.specialRequests || '',
  specialRequests: raw.specialRequests || ''
});

/** Label, colour and rank: the lowest rank needs attention first. */
export const statusOf = (booking, today) => {
  const { status, checkInDate, checkOutDate } = booking;
  switch (status) {
    case 'CHECKED_IN':
      if (checkOutDate < today) return { label: 'Départ en retard', color: LATE, rank: 0 };
      if (checkOutDate === today) return { label: "Départ aujourd’hui", color: TODAY, rank: 1 };
      return { label: 'En séjour', color: GOOD, rank: 2 };
    case 'CONFIRMED':
      if (checkInDate < today) return { label: 'Arrivée en retard', color: LATE, rank: 0 };
      if (checkInDate === today) return { label: "Arrivée aujourd’hui", color: TODAY, rank: 1 };
      return { label: 'Confirmée', color: EXPECTED, rank: 4 };
    case 'PENDING':
      if (checkInDate < today) return { label: 'À confirmer', color: LATE, rank: 0 };
      if (checkInDate === today) return { label: 'À confirmer', color: TODAY, rank: 1 };
      return { label: 'À confirmer', color: TODAY, rank: 3 };
    case 'CHECKED_OUT':
      return { label: 'Séjour terminé', color: QUIET, rank: 5 };
    case 'NO_SHOW':
      return { label: 'Absent', color: QUIET, rank: 6 };
    default:
      return { label: 'Annulée', color: QUIET, rank: 6 };
  }
};

const time = (value) => (value ? new Date(value).getTime() || 0 : 0);
const compare = (a = '', b = '') => (a < b ? -1 : a > b ? 1 : 0);

/** The dates really spent at the hotel once the guest is there, the booked dates before. */
export const stayOf = (booking) => [
  (['CHECKED_IN', 'CHECKED_OUT'].includes(booking.status) && booking.actualCheckInDate) || booking.checkInDate,
  (booking.status === 'CHECKED_OUT' && booking.actualCheckOutDate) || booking.checkOutDate
];

const byAttention = (today) => (a, b) => {
  const [x, y] = [statusOf(a, today).rank, statusOf(b, today).rank];
  if (x !== y) return x - y;
  const day = (booking) => (booking.status === 'CHECKED_IN' ? booking.checkOutDate : booking.checkInDate);
  if (x === 5) return compare(stayOf(b)[1], stayOf(a)[1]);
  if (x === 6) return time(b.cancelledAt) - time(a.cancelledAt) || compare(b.checkInDate, a.checkInDate);
  return compare(day(a), day(b)) || compare(a.guestName, b.guestName);
};

const plain = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const digits = (text) => String(text || '').replace(/\D/g, '');

/** A search looks through every booking, by name, phone, reference or room. */
export const matches = (booking, search) => {
  const words = plain(search);
  const number = digits(search);
  const isPhone = number.length >= 3 && !/[a-z]/.test(words);
  return plain(booking.guestName).includes(words)
    || plain(booking.bookingReference).includes(words)
    || plain(booking.roomNumber) === words
    || (isPhone && digits(booking.guestPhone).includes(number));
};

/** What the home page can ask to see alone in the first list. */
export const FILTERS = {
  pending: { label: 'Réservations à confirmer', empty: 'Aucune réservation à confirmer.', keeps: (booking) => booking.status === 'PENDING' },
  'no-room': {
    label: 'Réservations sans chambre',
    empty: 'Toutes les réservations ont une chambre.',
    keeps: (booking) => ['PENDING', 'CONFIRMED'].includes(booking.status) && !booking.roomNumber
  }
};

export const rowsFor = (bookings, tab, search, today, filter) => bookings
  .filter((booking) => (plain(search) ? matches(booking, search) : tabOf(booking) === tab && (!filter || filter.keeps(booking))))
  .sort(byAttention(today));

const parts = (ymd) => {
  const [year, month, day] = ymd.split('-').map(Number);
  return {
    year,
    month: new Date(year, month - 1, 1).toLocaleDateString('fr-FR', { month: 'long' }),
    day: day === 1 ? '1er' : String(day)
  };
};

/** « 24 – 27 décembre », with the year when it is not the current one. */
export const stayText = ([from, to], today) => {
  if (!from || !to) return '—';
  const a = parts(from);
  const b = parts(to);
  const year = String(a.year) !== today.slice(0, 4) ? ` ${b.year}` : '';
  if (from === to) return `${a.day} ${a.month}${year}`;
  return a.month === b.month && a.year === b.year
    ? `${a.day} – ${b.day} ${b.month}${year}`
    : `${a.day} ${a.month} – ${b.day} ${b.month}${year}`;
};

export const countNights = (nights) => `${nights} nuit${nights > 1 ? 's' : ''}`;

/** « Prévu le 25 décembre. 1 nuit de plus est comptée. » */
export const lateText = (checkOutDate, today) => {
  const nights = nightsBetweenYmd(checkOutDate, today);
  return `Prévu le ${stayText([checkOutDate, checkOutDate], today)}. ${countNights(nights)} de plus ${nights > 1 ? 'sont comptées' : 'est comptée'}.`;
};

export const nightsText = ([from, to]) => {
  const nights = nightsBetweenYmd(from, to);
  return nights > 0 ? countNights(nights) : '';
};

/** « 2 nuits × 25 000 », the first line of every invoice. */
export const nightsPrice = (nights, rate) => `${countNights(nights)} × ${formatNumber(rate)}`;

/** One invoice line per tax. */
export const taxLines = (breakdown) => (breakdown?.taxes || []).map((tax) => [
  `${tax.name} (${tax.type === 'PERCENTAGE' ? `${tax.rate} %` : formatFCFA(tax.rate)})`, formatFCFA(tax.amount)
]);

export const chargeName = (charge) => charge.label || charge.name || charge.description || charge.service || 'Frais';

/** The server's explanation when it refuses, otherwise ours. */
export const reasonOf = (error, fallback) => {
  const body = error?.response?.data ?? error?.originalError?.response?.data;
  const text = typeof body === 'string' ? body : body?.message;
  // A page of code from a server that is restarting is not a reason
  return typeof text === 'string' && text.trim() && text.length < 300 && !text.includes('<') ? text : fallback;
};

/** Extra charges already added to the stay. */
export const chargesOf = (booking) => {
  try {
    const list = JSON.parse(booking?.chargesJson || '[]');
    return Array.isArray(list) ? list : [];
  } catch (error) {
    return [];
  }
};

/** Nights spent after the departure date: the departure window bills them. */
export const extraNightsOf = (booking, today) =>
  (booking?.status === 'CHECKED_IN' && booking.checkOutDate < today ? nightsBetweenYmd(booking.checkOutDate, today) : 0);

/** The nights to bill for a guest who stays after the departure date, as the departure window counts them. */
const lateStay = (booking, calculateTaxes, today) => {
  if (!extraNightsOf(booking, today)) return null;
  const nights = nightsBetweenYmd(booking.actualCheckInDate || booking.checkInDate, today);
  const rate = Number(booking.pricePerNight || 0);
  const extras = chargesOf(booking).reduce((sum, charge) => sum + (Number(charge.amount || charge.price) || 0), 0);
  return rate ? { nights, taxes: calculateTaxes(rate, nights, extras) } : null;
};

/**
 * What the booking costs. Once the guest has arrived the server's total is the one
 * that counts: it holds the nights agreed at arrival and the extra charges. With today's
 * date, the nights of a guest who is late to leave are added.
 */
export const totalOf = (booking, calculateTaxes, getRoomPrice, today) => {
  if (!booking) return 0;
  const late = today && lateStay(booking, calculateTaxes, today);
  if (late) return late.taxes.grandTotal;
  const stored = Number(booking.totalPrice || 0);
  if (!['PENDING', 'CONFIRMED'].includes(booking.status)) return stored;
  const nights = nightsBetweenYmd(booking.checkInDate, booking.checkOutDate);
  const rate = Number(booking.pricePerNight || (booking.roomType && getRoomPrice(booking.roomType)) || 0);
  return rate && nights ? calculateTaxes(rate, nights, 0).grandTotal : stored;
};

/** An absent guest can be restored during the 24 hours that follow, as the server checks. */
export const canRestore = (booking, now = Date.now()) =>
  booking.status === 'NO_SHOW' && time(booking.cancelledAt) > 0
  && now - time(booking.cancelledAt) <= 24 * 60 * 60 * 1000;

const storedTaxes = (booking) => {
  try {
    return booking.taxBreakdown ? JSON.parse(booking.taxBreakdown) : null;
  } catch (error) {
    return null;
  }
};

/** The bill line by line, for the receipt and the details: the lines always add up to the total. */
export const invoiceOf = (booking, calculateTaxes, getRoomPrice, today) => {
  const late = today && lateStay(booking, calculateTaxes, today);
  const total = totalOf(booking, calculateTaxes, getRoomPrice, today);
  const paid = Number(booking.amountPaid || 0);
  const nights = late?.nights || Number(booking.actualNights) || nightsBetweenYmd(booking.checkInDate, booking.checkOutDate);
  const rate = Number(booking.pricePerNight || (booking.roomType && getRoomPrice(booking.roomType)) || 0);
  const charges = chargesOf(booking).map((charge) => [chargeName(charge), Number(charge.amount || charge.price) || 0]);
  const extras = charges.reduce((sum, [, amount]) => sum + amount, 0);

  let taxes = late ? late.taxes : storedTaxes(booking);
  if (!taxes?.taxes) {
    const current = calculateTaxes(rate, nights, extras);
    taxes = Math.round(current.grandTotal) === Math.round(total) ? current : null;
  }
  const taxed = (taxes?.taxes || []).reduce((sum, tax) => sum + Number(tax.amount || 0), 0);
  // A late departure fee or a price agreed at the desk has no line of its own on the server
  const gap = Math.round(total - rate * nights - extras - taxed);
  return {
    total,
    paid,
    left: total - paid,
    rows: [
      rate * nights > 0 && [nightsPrice(nights, rate), formatFCFA(rate * nights)],
      ...charges.map(([name, amount]) => [name, formatFCFA(amount)]),
      ...taxLines(taxes),
      gap !== 0 && [gap > 0 ? 'Autres frais' : booking.status === 'CHECKED_OUT' ? 'Réduction' : 'Prix ajusté', formatFCFA(gap)]
    ].filter(Boolean)
  };
};

/** « 25 décembre, 09:40 », at the hotel's time. */
export const momentText = (value, today) => {
  if (!value) return '—';
  const date = new Date(value);
  const zone = { timeZone: 'Africa/Ndjamena' };
  const year = date.toLocaleDateString('fr-FR', { ...zone, year: 'numeric' });
  const day = date.toLocaleDateString('fr-FR', { ...zone, day: 'numeric', month: 'long', ...(year !== today.slice(0, 4) && { year: 'numeric' }) });
  return `${day}, ${date.toLocaleTimeString('fr-FR', { ...zone, hour: '2-digit', minute: '2-digit' })}`;
};
