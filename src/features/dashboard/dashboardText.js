// French wording for dashboard texts. The server now writes French itself;
// the patterns cover the English texts older versions still send.

import { withApostrophes } from '../../lib/formatters';

const TITLES = {
  'Room Assignment Needed': 'Chambre à attribuer',
  'Payment Pending': 'Paiement en attente',
  'Check-in Required': 'Arrivée à enregistrer',
  'Overdue Check-out': 'Départ en retard'
};

const MESSAGES = [
  [/^(\d+) reservations? for today\/tomorrow need room assignment$/, (m) =>
    m[1] > 1
      ? `${m[1]} réservations pour aujourd’hui ou demain n’ont pas de chambre`
      : "1 réservation pour aujourd’hui ou demain n’a pas de chambre"],
  [/^Guest (.+) is awaiting check-in for reservation (.+)$/, (m) => `${m[1]} : arrivée à enregistrer pour la réservation ${m[2]}`],
  [/^Room (.+) - Guest (.+) hasn't checked out \(Due: (.+)\)$/, (m) => `Chambre ${m[1]} : ${m[2]} devait partir à ${m[3]}`],
  [/^Reservation (.+) - (.+) payment due$/, (m) => `Réservation ${m[1]} : reste à payer ${m[2]}`]
];

const ACTIVITIES = [
  [/^Check-out completed for Room (.+)$/, (m) => `Départ enregistré, chambre ${m[1]}`],
  [/^Guest checked in to Room (.+)$/, (m) => `Arrivée enregistrée, chambre ${m[1]}`],
  [/^Guest checked in to room$/, () => 'Arrivée enregistrée'],
  [/^Check-out completed for room$/, () => 'Départ enregistré'],
  [/^New reservation created for Room (.+)$/, (m) => `Nouvelle réservation, chambre ${m[1]}`],
  [/^New reservation created for room assignment pending$/, () => 'Nouvelle réservation, chambre à attribuer'],
  [/^Reservation confirmed for (.+)$/, (m) => `Réservation confirmée pour ${m[1]}`],
  [/^Reservation restored for (.+)$/, (m) => `Réservation restaurée pour ${m[1]}`],
  [/^Reservation cancelled for (.+)$/, (m) => `Réservation annulée pour ${m[1]}`],
  [/^Guest no-show for (.+)$/, (m) => `Client non venu : ${m[1]}`]
];

const translate = (patterns, text) => {
  for (const [pattern, toFrench] of patterns) {
    const match = text.match(pattern);
    if (match) return toFrench(match);
  }
  return text;
};

export const alertTitle = (title = '') => TITLES[title] || title;
export const alertMessage = (message = '') => withApostrophes(translate(MESSAGES, message));
export const activityText = (description) =>
  description ? translate(ACTIVITIES, description) : 'Activité sans description';

/** The server writes these words when the booking has no room yet. */
export const hasRoom = (roomNumber) => Boolean(roomNumber) && !['Not Assigned', 'N/A', 'Non assignée'].includes(roomNumber);

/** "Chambre 3", or "À choisir" when the booking has no room yet. */
export const roomLabel = (roomNumber) => (hasRoom(roomNumber) ? `Chambre ${roomNumber}` : 'À choisir');

export const userLabel = (user) => (!user || user === 'System' ? 'Système' : user);
