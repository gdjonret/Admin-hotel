import {
  barsOf, bestText, comparison, countryRows, dateError, datesOf, monthsOffered, periodLabel, scaleFor
} from './report';

const plain = (text) => text.replace(/[\u202f\u00a0]/g, ' ');
const compare = (to, previousFrom, previousTo, previousReceived = 100) =>
  comparison({ to, previousFrom, previousTo, previousReceived, received: 114 }).text;
const days = (from, count, amount = () => 0) => Array.from({ length: count }, (_, i) => ({
  date: new Date(Date.parse(`${from}T12:00:00Z`) + i * 86400000).toISOString().slice(0, 10), amount: amount(i)
}));

test('each choice of the list gives the right dates', () => {
  const today = '2026-03-02';
  expect(datesOf('today', today)).toEqual({ from: today, to: today });
  expect(datesOf('week', today)).toEqual({ from: '2026-02-24', to: today });
  expect(datesOf('month', today)).toEqual({ from: '2026-03-01', to: today });
  expect(datesOf('last-month', today)).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  expect(datesOf('last-month', '2026-01-31')).toEqual({ from: '2025-12-01', to: '2025-12-31' });
  expect(datesOf('year', today)).toEqual({ from: '2026-01-01', to: today });
  expect(datesOf('last-year', today)).toEqual({ from: '2025-01-01', to: '2025-12-31' });
  expect(datesOf('2024-02', today)).toEqual({ from: '2024-02-01', to: '2024-02-29' });
  expect(monthsOffered('2026-01-31').slice(0, 2)).toEqual([
    { value: '2026-01', label: 'Janvier 2026' }, { value: '2025-12', label: 'Décembre 2025' }
  ]);
});

test('dates that make no sense are explained', () => {
  const today = '2026-12-25';
  expect(dateError({ from: '2026-12-10', to: '2026-12-20' }, today)).toBeNull();
  expect(dateError({ from: '2024-12-25', to: today }, today)).toBeNull();
  expect(dateError({ from: '', to: today }, today)).toMatch('deux dates');
  expect(dateError({ from: '2026-12-20', to: '2026-12-10' }, today)).toMatch('avant');
  expect(dateError({ from: '2026-12-20', to: '2026-12-26' }, today)).toMatch("aujourd’hui");
  expect(dateError({ from: '2024-12-24', to: today }, today)).toMatch('2 ans');
});

test('periods are written in French', () => {
  expect(periodLabel('2026-12-01', '2026-12-25')).toBe('Du 1er au 25 décembre 2026');
  expect(periodLabel('2026-12-01', '2026-12-01')).toBe('Le 1er décembre 2026');
  expect(periodLabel('2026-11-28', '2026-12-05')).toBe('Du 28 novembre au 5 décembre 2026');
  expect(periodLabel('2025-12-20', '2026-01-05')).toBe('Du 20 décembre 2025 au 5 janvier 2026');
});

test('the period compared with is named', () => {
  expect(compare('2026-12-25', '2026-11-01', '2026-11-25')).toBe('+14 % par rapport à la période du 1er au 25 novembre');
  expect(compare('2026-11-30', '2026-10-01', '2026-10-31')).toBe('+14 % par rapport à octobre');
  expect(compare('2026-01-31', '2025-12-01', '2025-12-31')).toBe('+14 % par rapport à décembre 2025');
  expect(compare('2025-12-31', '2024-01-01', '2024-12-31')).toBe('+14 % par rapport à 2024');
  expect(compare('2026-12-25', '2025-01-01', '2025-12-25')).toBe('+14 % par rapport à la période du 1er janvier au 25 décembre 2025');
  expect(compare('2026-12-25', '2026-12-24', '2026-12-24')).toBe('+14 % par rapport au 24 décembre');
  expect(compare('2026-12-25', '2026-12-24', '2026-12-24', 0)).toBe('Rien reçu le 24 décembre');
  expect(compare('2026-12-25', '2026-11-01', '2026-11-25', 200)).toBe('−43 % par rapport à la période du 1er au 25 novembre');
});

test('short periods are drawn by day and long ones by month', () => {
  const month = barsOf(days('2026-12-01', 31, (i) => (i === 10 ? 290000 : 0)));
  expect(month.map((bar) => bar.mark).filter(Boolean)).toEqual(['1', '5', '10', '15', '20', '25', '31']);
  expect(plain(bestText(month))).toBe('Meilleur jour : 11 décembre, 290 000 FCFA');

  const year = barsOf(days('2026-01-01', 359, (i) => (i < 31 ? 1000 : 10)));
  expect(year).toHaveLength(12);
  expect(year[0]).toMatchObject({ key: '2026-01', amount: 31000, name: 'janvier 2026', initial: 'J' });
  expect(plain(bestText(year))).toBe('Meilleur mois : janvier 2026, 31 000 FCFA');
  expect(bestText(barsOf(days('2026-12-25', 1, () => 5000)))).toBeNull();
  expect(bestText(barsOf(days('2026-12-01', 5)))).toBeNull();
});

test('the chart scale is round and always reaches the best amount', () => {
  expect(scaleFor(290000)).toEqual([0, 100000, 200000, 300000]);
  for (const max of [1, 999, 15000, 100000, 1234567]) {
    const lines = scaleFor(max);
    expect(lines[lines.length - 1]).toBeGreaterThanOrEqual(max);
    expect(lines.length).toBeLessThanOrEqual(6);
  }
});

test('small countries are grouped and unknown ones come last', () => {
  const countries = [9, 6, 3, 2, 1, 1].map((reservations, i) => ({ name: `Pays ${i}`, reservations }));
  const rows = countryRows({ countries, withoutCountry: 3, reservationsMade: 25 });
  expect(rows.map((row) => [row.name, row.count])).toEqual([
    ['Pays 0', 9], ['Pays 1', 6], ['Pays 2', 3], ['Pays 3', 2], ['2 autres pays', 2], ['Non précisé', 3]
  ]);
  expect(rows[0].percent).toBe(36);
  expect(countryRows({ countries: [], withoutCountry: 0, reservationsMade: 0 })).toEqual([]);
});
