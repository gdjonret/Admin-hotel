// The pages of the menu, for the side menu and the phone menu.
import {
  MdBadge, MdCalendarToday, MdCategory, MdDashboard, MdHotel, MdInsertChart, MdMailOutline, MdPeople, MdSettings
} from 'react-icons/md';

// The most used first
export const PAGES = [
  { to: '/', label: 'Tableau de bord', Icon: MdDashboard },
  { to: '/reservations', label: 'Réservations', Icon: MdCalendarToday },
  { label: 'Chambres', Icon: MdHotel, pages: [
    { to: '/rooms', label: 'Toutes les chambres', shortLabel: 'Chambres', Icon: MdHotel },
    { to: '/room-types', label: 'Types de chambres', Icon: MdCategory, adminOnly: true }
  ] },
  { to: '/guests', label: 'Clients', Icon: MdPeople },
  { to: '/messages', label: 'Messagerie', Icon: MdMailOutline, counted: true },
  { to: '/reports', label: 'Rapports', Icon: MdInsertChart, adminOnly: true },
  { to: '/staff', label: 'Personnel', Icon: MdBadge, adminOnly: true }
];

export const TOOLS = [
  { to: '/settings', label: 'Paramètres', Icon: MdSettings, adminOnly: true }
];

export const allowed = (pages, isAdmin) => pages
  .filter((page) => isAdmin || !page.adminOnly)
  .map((page) => (page.pages ? { ...page, pages: allowed(page.pages, isAdmin) } : page));

const TITLES = Object.fromEntries([
  ...PAGES.flatMap((page) => page.pages || [page]), ...TOOLS,
  { to: '/account', label: 'Mon profil' }, { to: '/login', label: 'Connexion' }
].map((page) => [page.to, page.shortLabel || page.label]));

/** The name of a page, for the tab of the browser. */
export const titleOf = (path) => TITLES[path] || 'Page introuvable';

export const countText = (count) => (count > 99 ? '99+' : count);
