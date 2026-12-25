// The team: names of the statuses, lists and search.
import { stayText } from '../reservations/bookings';

export const STATUS = {
  Active: { label: 'En poste', color: '#2d6a4f' },
  'On Leave': { label: 'En congé', color: '#d9962b' },
  Terminated: { label: 'Parti', color: '#b3beb8' }
};

export const TEAM = 'Équipe';
export const GONE = 'Partis';

export const statusOf = (person) => STATUS[person.status] || STATUS.Active;
export const nameOf = (person) => `${person.firstName || ''} ${person.lastName || ''}`.trim() || 'Sans nom';
export const listOf = (person) => (person.status === 'Terminated' ? GONE : TEAM);
export const byName = (a, b) => nameOf(a).localeCompare(nameOf(b), 'fr');

/** « 12 mars 2023 », always with the year. */
export const hiredText = (day) => {
  if (!day) return '—';
  const year = day.slice(0, 4);
  const text = stayText([day, day], day);
  return text.includes(year) ? text : `${text} ${year}`;
};

const plain = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const digits = (text) => String(text || '').replace(/\D/g, '');

export const matches = (person, search) => {
  const words = plain(search);
  const number = digits(search);
  return [nameOf(person), person.position, person.email].some((text) => plain(text).includes(words))
    || (number.length >= 3 && !/[a-z]/.test(words) && digits(person.phone).includes(number));
};
