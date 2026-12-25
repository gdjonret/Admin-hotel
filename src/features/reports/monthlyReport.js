import { todayYmdTZ } from '../../lib/dates';
import { formatFCFA } from '../../lib/formatters';

const MONTHS_OFFERED = 24;
const COUNTRIES_SHOWN = 5;

const dateOf = (ymd) => new Date(`${ymd}T12:00:00Z`);
const inFrench = (date, options) => date.toLocaleDateString('fr-FR', { timeZone: 'UTC', ...options });

/** The usual amounts, with wider spaces that stay readable in large figures */
export const money = (amount) => formatFCFA(amount).replace(/\u202f/g, '\u00a0');

export const dayNumber = (ymd) => Number(ymd.slice(8, 10));
const ordinal = (ymd) => (dayNumber(ymd) === 1 ? '1er' : String(dayNumber(ymd)));

/** "11 décembre", "1er décembre" */
export const dayLabel = (ymd) => `${ordinal(ymd)} ${inFrench(dateOf(ymd), { month: 'long' })}`;

/** Months that can be opened, the current one first */
export function monthsOffered(today = todayYmdTZ()) {
  const [year, month] = today.split('-').map(Number);
  return Array.from({ length: MONTHS_OFFERED }, (_, back) => {
    const date = new Date(Date.UTC(year, month - 1 - back, 1, 12));
    const label = inFrench(date, { month: 'long', year: 'numeric' });
    return { value: date.toISOString().slice(0, 7), label: label.charAt(0).toUpperCase() + label.slice(1) };
  });
}

/** "Du 1er au 25 décembre 2026" */
export function periodLabel(from, to) {
  const end = `${dayLabel(to)} ${to.slice(0, 4)}`;
  return from === to ? `Le ${end}` : `Du 1er au ${end}`;
}

/** Change against the month before; a month in progress is compared over the same days */
export function comparison({ received, previousReceived, previousTo, inProgress }) {
  const month = inFrench(dateOf(previousTo), { month: 'long' });
  const oneDay = dayNumber(previousTo) === 1;
  if (!(previousReceived > 0)) {
    const when = !inProgress ? `en ${month}` : oneDay ? `le 1er ${month}` : `du 1er au ${dayLabel(previousTo)}`;
    return { tone: '', text: `Rien reçu ${when}` };
  }
  const before = !inProgress ? `à ${month}` : oneDay ? `au 1er ${month}` : `au 1er au ${dayLabel(previousTo)}`;
  const change = Math.round(((received - previousReceived) / previousReceived) * 100);
  const sign = change > 0 ? '+' : change < 0 ? '−' : '';
  return {
    tone: change > 0 ? 'up' : change < 0 ? 'down' : '',
    text: `${sign}${Math.abs(change)} % par rapport ${before}`
  };
}

/** Day with the most money received, or null if nothing was received */
export function bestDay(daily) {
  const best = daily.reduce((a, b) => (b.amount > a.amount ? b : a), daily[0]);
  return best && best.amount > 0 ? best : null;
}

/** Round amounts for the lines of the chart, from 0 to just above the best day */
export function scaleFor(max) {
  const rough = max / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

/** 1, 5, 10… and the last day, without two numbers touching */
export const showsNumber = (day, last) =>
  day === 1 || day === last || (day % 5 === 0 && last - day > 1);

/** The main countries, the others together, then the reservations without a country */
export function countryRows({ countries, withoutCountry, reservationsMade }) {
  const shown = countries.length > COUNTRIES_SHOWN ? COUNTRIES_SHOWN - 1 : countries.length;
  const rows = countries.slice(0, shown).map((c) => ({ name: c.name, count: c.reservations }));
  const others = countries.slice(shown);
  if (others.length > 0) {
    rows.push({
      name: `${others.length} autres pays`, tone: 'others',
      count: others.reduce((sum, c) => sum + c.reservations, 0)
    });
  }
  if (withoutCountry > 0) rows.push({ name: 'Non précisé', tone: 'unknown', count: withoutCountry });
  const most = Math.max(...rows.map((row) => row.count), 1);
  return rows.map((row) => ({
    ...row,
    percent: Math.round((row.count / reservationsMade) * 100),
    width: (row.count / most) * 100
  }));
}
