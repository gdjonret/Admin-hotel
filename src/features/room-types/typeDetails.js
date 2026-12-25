// Reads and writes what the booking website shows for a type of room.
const parse = (json, fallback) => {
  try {
    return JSON.parse(json || 'null') ?? fallback;
  } catch (error) {
    return fallback;
  }
};

export const photosOf = (type) => {
  const listed = parse(type?.images, []);
  return [...new Set([type?.featuredImage, ...(Array.isArray(listed) ? listed : [])].filter(Boolean))];
};

/** Photos saved as « /images/… » are kept by the server. */
export const photoUrl = (photo) => {
  const server = process.env.REACT_APP_API_URL || process.env.REACT_APP_BACKEND_URL || 'http://localhost:8080';
  return /^(https?:|data:)/.test(photo) ? photo : `${server}${photo.startsWith('/') ? '' : '/'}${photo}`;
};

/** The website has its own names for the two usual types, translated in English. */
export const websiteName = (name) => {
  if (/deluxe/i.test(name)) return 'Chambre Deluxe';
  return /standard/i.test(name) ? 'Chambre Standard' : name.trim();
};

/**
 * The usual equipment. `value` is what is saved: the website translates exactly these words.
 */
const USUAL = [
  { value: 'Air conditioning', label: 'Climatisation', list: 'equipment' },
  { value: 'Television', label: 'Télévision', list: 'equipment' },
  { value: 'Work desk', label: 'Bureau de travail', list: 'equipment' },
  { value: 'Wi-Fi', label: 'Wi-Fi', list: 'equipment' },
  { value: 'Minibar', label: 'Minibar', list: 'equipment' },
  { value: 'Eau chaude', label: 'Eau chaude', list: 'amenities' },
  { value: 'Serviettes et draps', label: 'Serviettes et draps', list: 'amenities' },
  { value: 'Savon et papier toilette', label: 'Savon et papier toilette', list: 'amenities' }
];

export const DEFAULT_EQUIPMENT = JSON.stringify({
  equipment: ['Air conditioning', 'Television', 'Work desk'],
  amenities: ['Eau chaude', 'Serviettes et draps', 'Savon et papier toilette']
});

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Every line of the list to tick: the usual equipment, then what this type has besides. */
export const equipmentOf = (json) => {
  const saved = parse(json, {});
  const lists = ['equipment', 'amenities'].flatMap((list) =>
    (Array.isArray(saved?.[list]) ? saved[list] : []).map((value) => ({ value: String(value), list })));
  const isUsual = (item) => USUAL.find((usual) => same(usual.value, item.value) || same(usual.label, item.value));
  return [
    ...USUAL.map((usual) => {
      const found = lists.find((item) => isUsual(item) === usual);
      return { ...usual, ...found, checked: Boolean(found) };
    }),
    ...lists.filter((item) => !isUsual(item)).map((item) => ({ ...item, label: item.value, checked: true }))
  ];
};

export const equipmentJson = (lines) => {
  const values = (list) => lines.filter((line) => line.checked && line.list === list).map((line) => line.value);
  return JSON.stringify({ equipment: values('equipment'), amenities: values('amenities') });
};

export const hasLine = (lines, text) => lines.find((line) => same(line.label, text) || same(line.value, text));
