import { bestDay, comparison, countryRows, monthsOffered, periodLabel, scaleFor, showsNumber } from './monthlyReport';

const month = { received: 114, previousReceived: 100, previousTo: '2026-11-25', inProgress: true };

test('a month in progress is compared with the same days', () => {
  expect(comparison(month)).toEqual({ tone: 'up', text: '+14 % par rapport au 1er au 25 novembre' });
  expect(comparison({ ...month, received: 80 })).toEqual({ tone: 'down', text: '−20 % par rapport au 1er au 25 novembre' });
  expect(comparison({ ...month, previousTo: '2026-11-01' }).text).toBe('+14 % par rapport au 1er novembre');
  expect(comparison({ ...month, previousTo: '2026-11-30', inProgress: false }).text).toBe('+14 % par rapport à novembre');
  expect(comparison({ ...month, previousReceived: 0 })).toEqual({ tone: '', text: 'Rien reçu du 1er au 25 novembre' });
});

test('periods and months are written in French', () => {
  expect(periodLabel('2026-12-01', '2026-12-25')).toBe('Du 1er au 25 décembre 2026');
  expect(periodLabel('2026-12-01', '2026-12-01')).toBe('Le 1er décembre 2026');
  const months = monthsOffered('2026-01-31');
  expect(months.slice(0, 2)).toEqual([
    { value: '2026-01', label: 'Janvier 2026' }, { value: '2025-12', label: 'Décembre 2025' }
  ]);
});

test('the chart scale is round and always reaches the best day', () => {
  expect(scaleFor(290000)).toEqual([0, 100000, 200000, 300000]);
  expect(scaleFor(420000)).toEqual([0, 100000, 200000, 300000, 400000, 500000]);
  for (const max of [1, 999, 15000, 100000, 1234567]) {
    const lines = scaleFor(max);
    expect(lines[lines.length - 1]).toBeGreaterThanOrEqual(max);
    expect(lines.length).toBeLessThanOrEqual(6);
  }
  expect([1, 2, 5, 30, 31].filter((day) => showsNumber(day, 31))).toEqual([1, 5, 31]);
  expect(bestDay([{ amount: 0 }, { amount: 0 }])).toBeNull();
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
