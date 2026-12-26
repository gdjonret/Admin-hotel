// Reads the messages sent from the Contact page of the website.
const ZONE = 'Africa/Ndjamena';

/** The server keeps « l'aéroport » as « l&#39;aéroport ». */
export const decode = (text) => {
  const reader = document.createElement('textarea');
  reader.innerHTML = String(text || '').replace(/<br\s*\/?>(\n)?/gi, '\n').replace(/<\/?(p|b|i|em|strong)( [^>]*)?>/gi, '');
  return reader.value.trim();
};

export const toMessage = (raw) => ({
  id: raw.id,
  name: decode(raw.senderName),
  email: raw.senderEmail,
  subject: decode(raw.subject),
  text: decode(raw.message),
  createdAt: raw.createdAt,
  isRead: raw.isRead
});

const dayOf = (date) => date.toLocaleDateString('en-CA', { timeZone: ZONE });

/** « 14:51 » today, « Hier », then the day. */
export const shortDate = (value, now = new Date()) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  if (dayOf(date) === dayOf(now)) return date.toLocaleTimeString('fr-FR', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' });
  if (dayOf(date) === dayOf(new Date(now.getTime() - 86400000))) return 'Hier';
  const sameYear = dayOf(date).slice(0, 4) === dayOf(now).slice(0, 4);
  return date.toLocaleDateString('fr-FR', { timeZone: ZONE, day: 'numeric', month: 'short', year: sameYear ? undefined : 'numeric' });
};

export const longDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('fr-FR', { timeZone: ZONE, dateStyle: 'long', timeStyle: 'short' });
};

export const excerpt = (text) => {
  const rest = text.replace(/^bonjour[\s,.!]*/i, '').replace(/\s+/g, ' ');
  return rest.charAt(0).toUpperCase() + rest.slice(1);
};

const plain = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export const matches = (message, search) =>
  [message.name, message.email, message.subject, message.text].some((text) => plain(text).includes(plain(search)));

export const gmailUrl = ({ email, subject }) => `https://mail.google.com/mail/?${new URLSearchParams({
  view: 'cm', fs: '1', to: email, su: `Re: ${subject}`
})}`;
