import { todayYmdTZ } from '../../lib/dates';
import { formatFCFA } from '../../lib/formatters';

const MONTHS_OFFERED = 24;
const COUNTRIES_SHOWN = 5;
const LONGEST_BY_DAY = 62;

const dateOf = (ymd) => new Date(`${ymd}T12:00:00Z`);
const inFrench = (date, options) => date.toLocaleDateString('fr-FR', { timeZone: 'UTC', ...options });

/** The usual amounts, with wider spaces that stay readable in large figures */
export const money = (amount) => formatFCFA(amount).replace(/\u202f/g, '\u00a0');

export const nightsText = (nights, available) =>
  `${nights.toLocaleString('fr-FR')} sur ${available.toLocaleString('fr-FR')}`.replace(/\u202f/g, '\u00a0');

const monthName = (ymd) => inFrench(dateOf(ymd), { month: 'long' });
const yearOf = (ymd) => ymd.slice(0, 4);
const monthOf = (ymd) => ymd.slice(0, 7);
const dayNumber = (ymd) => Number(ymd.slice(8, 10));
const ordinal = (ymd) => (dayNumber(ymd) === 1 ? '1er' : String(dayNumber(ymd)));
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const moved = (ymd, days) => {
  const date = dateOf(ymd);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const lastDayOf = (month) => {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number, 0, 12)).toISOString().slice(0, 10);
};
const wholeMonth = (month) => ({ from: `${month}-01`, to: lastDayOf(month) });

/** "11 décembre", "1er décembre" */
export const dayLabel = (ymd) => `${ordinal(ymd)} ${monthName(ymd)}`;

/** Months that can be opened, the current one first */
export function monthsOffered(today = todayYmdTZ()) {
  const [year, month] = today.split('-').map(Number);
  return Array.from({ length: MONTHS_OFFERED }, (_, back) => {
    const value = new Date(Date.UTC(year, month - 1 - back, 1, 12)).toISOString().slice(0, 7);
    return { value, label: capital(`${monthName(`${value}-01`)} ${value.slice(0, 4)}`) };
  });
}

export const PERIODS = [
  { value: 'today', label: "Aujourd'hui" },
  { value: 'week', label: '7 derniers jours' },
  { value: 'month', label: 'Ce mois' },
  { value: 'last-month', label: 'Mois précédent' },
  { value: 'year', label: 'Cette année' },
  { value: 'last-year', label: 'Année précédente' },
  { value: 'one-month', label: 'Choisir un mois' },
  { value: 'dates', label: 'Choisir les dates' }
];

/** First and last day of a period of the list. A month in progress is cut at today by the server. */
export function datesOf(period, today = todayYmdTZ()) {
  const year = Number(yearOf(today));
  switch (period) {
    case 'today': return { from: today, to: today };
    case 'week': return { from: moved(today, -6), to: today };
    case 'last-month': return wholeMonth(monthOf(moved(`${monthOf(today)}-01`, -1)));
    case 'year': return { from: `${year}-01-01`, to: today };
    case 'last-year': return { from: `${year - 1}-01-01`, to: `${year - 1}-12-31` };
    case 'month': return { from: `${monthOf(today)}-01`, to: today };
    default: return wholeMonth(period);
  }
}

/** What is wrong with the dates typed, or null */
export function dateError({ from, to }, today = todayYmdTZ()) {
  if (!from || !to) return 'Indiquez les deux dates.';
  if (from > to) return 'La première date doit être avant la deuxième.';
  if (to > today) return "La deuxième date ne peut pas être après aujourd'hui.";
  if (to > `${Number(yearOf(from)) + 2}${from.slice(4)}`) return 'La période ne peut pas dépasser 2 ans.';
  return null;
}

/** "1er au 25 décembre", "28 novembre au 5 décembre", with the years only where they are needed */
function span(from, to, withYear) {
  const sameYear = yearOf(from) === yearOf(to);
  const start = monthOf(from) === monthOf(to) ? ordinal(from)
    : `${dayLabel(from)}${sameYear ? '' : ` ${yearOf(from)}`}`;
  return `${start} au ${dayLabel(to)}${withYear || !sameYear ? ` ${yearOf(to)}` : ''}`;
}

/** "Du 1er au 25 décembre 2026" */
export const periodLabel = (from, to) =>
  (from === to ? `Le ${dayLabel(to)} ${yearOf(to)}` : `Du ${span(from, to, true)}`);

/** Change against the period before, which the server chooses */
export function comparison({ to, received, previousReceived, previousFrom, previousTo }) {
  const year = yearOf(previousTo) === yearOf(to) ? '' : ` ${yearOf(previousTo)}`;
  const isMonth = monthOf(previousFrom) === monthOf(previousTo) && dayNumber(previousFrom) === 1
    && previousTo === lastDayOf(monthOf(previousTo)) && to === lastDayOf(monthOf(to));
  const isYear = previousFrom.endsWith('-01-01') && previousTo === `${yearOf(previousFrom)}-12-31`;

  let nothing;
  let before;
  if (isYear) {
    nothing = `en ${yearOf(previousTo)}`;
    before = `à ${yearOf(previousTo)}`;
  } else if (isMonth) {
    nothing = `en ${monthName(previousTo)}${year}`;
    before = `à ${monthName(previousTo)}${year}`;
  } else if (previousFrom === previousTo) {
    nothing = `le ${dayLabel(previousTo)}${year}`;
    before = `au ${dayLabel(previousTo)}${year}`;
  } else {
    nothing = `du ${span(previousFrom, previousTo, year)}`;
    before = `à la période du ${span(previousFrom, previousTo, year)}`;
  }
  if (!(previousReceived > 0)) return { tone: '', text: `Rien reçu ${nothing}` };

  const change = Math.round(((received - previousReceived) / previousReceived) * 100);
  const sign = change > 0 ? '+' : change < 0 ? '−' : '';
  return {
    tone: change > 0 ? 'up' : change < 0 ? 'down' : '',
    text: `${sign}${Math.abs(change)} % par rapport ${before}`
  };
}

/** Bars of the chart: one per day, or one per month for long periods */
export function barsOf(daily) {
  if (daily.length <= LONGEST_BY_DAY) {
    const last = daily.length - 1;
    return daily.map(({ date, amount }, index) => {
      const day = dayNumber(date);
      const numbered = daily.length <= 10 || index === 0 || index === last
        || (day % 5 === 0 && index > 1 && last - index > 1);
      return { key: date, amount, name: dayLabel(date), mark: numbered ? String(day) : '' };
    });
  }
  const months = new Map();
  daily.forEach(({ date, amount }) => months.set(monthOf(date), (months.get(monthOf(date)) || 0) + amount));
  return [...months].map(([month, amount]) => ({
    key: month,
    amount,
    name: `${monthName(`${month}-01`)} ${month.slice(0, 4)}`,
    mark: inFrench(dateOf(`${month}-01`), { month: 'short' }),
    initial: monthName(`${month}-01`).charAt(0).toUpperCase()
  }));
}

/** "Meilleur jour" or "Meilleur mois", or null when there is nothing to compare */
export function bestText(bars) {
  const best = bestBar(bars);
  if (!best || bars.length === 1) return null;
  return `Meilleur ${best.initial ? 'mois' : 'jour'} : ${best.name}, ${money(best.amount)}`;
}

/** Bar with the most money received, or null if nothing was received */
export function bestBar(bars) {
  const best = bars.reduce((a, b) => (b.amount > a.amount ? b : a), bars[0]);
  return best && best.amount > 0 ? best : null;
}

/** Round amounts for the lines of the chart, from 0 to just above the best day */
export function scaleFor(max) {
  const rough = max / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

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
