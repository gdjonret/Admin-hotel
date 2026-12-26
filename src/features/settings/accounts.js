// The accounts that can sign in: names, roles, last sign-in and checks.
const ZONE = 'Africa/Ndjamena';

export const ROLES = {
  RECEPTIONIST: { label: 'Réceptionniste', detail: 'Réservations, chambres, clients et messages. Pas de rapports, de personnel ni de paramètres.' },
  ADMIN: { label: 'Administrateur', detail: 'Tout, y compris les rapports, les salaires et les comptes.' }
};

export const nameOf = (account) => `${account.firstName || ''} ${account.lastName || ''}`.trim() || account.username;
export const roleOf = (account) => ROLES[account.role]?.label || '—';

const dayOf = (date) => date.toLocaleDateString('en-CA', { timeZone: ZONE });

/** « Aujourd'hui à 14:20 », « Hier à 21:40 », « 3 novembre », « Jamais ». */
export const lastLoginText = (value, now = new Date()) => {
  if (!value) return 'Jamais';
  const date = new Date(value);
  const time = date.toLocaleTimeString('fr-FR', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' });
  if (dayOf(date) === dayOf(now)) return `Aujourd’hui à ${time}`;
  if (dayOf(date) === dayOf(new Date(now.getTime() - 86400000))) return `Hier à ${time}`;
  const year = dayOf(date).slice(0, 4) === dayOf(now).slice(0, 4) ? undefined : 'numeric';
  return date.toLocaleDateString('fr-FR', { timeZone: ZONE, day: 'numeric', month: 'long', year });
};

export const checkPassword = (password) => (password.length < 8 ? { password: 'Au moins 8 caractères' } : {});

export const checkAccount = (form) => ({
  ...(!form.firstName.trim() && { firstName: 'Entrez le prénom' }),
  ...(!form.lastName.trim() && { lastName: 'Entrez le nom' }),
  ...(!form.username.trim() ? { username: "Entrez le nom d’utilisateur" }
    : /[\s@]/.test(form.username.trim()) && { username: 'Sans espace ni @' }),
  ...(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()) && { email: 'Entrez une adresse e-mail complète' })
});
