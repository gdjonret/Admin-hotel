import { DEFAULT_EQUIPMENT, equipmentJson, equipmentOf, photosOf, websiteName } from './typeDetails';

test('saving without a change keeps the words the website translates', () => {
  expect(JSON.parse(equipmentJson(equipmentOf(DEFAULT_EQUIPMENT)))).toEqual(JSON.parse(DEFAULT_EQUIPMENT));
  const own = { equipment: ['Climatisation', 'Balcon'], amenities: ['Eau chaude', 'Peignoir'] };
  expect(JSON.parse(equipmentJson(equipmentOf(JSON.stringify(own))))).toEqual(own);
});

test('damaged or missing details do not break the window', () => {
  expect(equipmentOf('oups').every((line) => !line.checked)).toBe(true);
  expect(equipmentOf(null)).toHaveLength(8);
  expect(photosOf({ images: 'oups', featuredImage: '/a.jpg' })).toEqual(['/a.jpg']);
  expect(photosOf({ images: '["/a.jpg","/b.jpg"]', featuredImage: '/b.jpg' })).toEqual(['/b.jpg', '/a.jpg']);
});

test('the website has its own names for the usual types', () => {
  expect(websiteName('STANDARD SINGLE ')).toBe('Chambre Standard');
  expect(websiteName('Suite')).toBe('Suite');
});
