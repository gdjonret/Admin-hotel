import { activityText, alertMessage, alertTitle, roomLabel, userLabel } from './dashboardText';

test('English texts from older servers are shown in French', () => {
  expect(alertTitle('Overdue Check-out')).toBe('Départ en retard');
  expect(alertMessage("Room 7 - Guest A B hasn't checked out (Due: 12:00)")).toBe('Chambre 7 : A B devait partir à 12:00');
  expect(alertMessage('Reservation HLP-1 - 25 000 FCFA payment due')).toBe('Réservation HLP-1 : reste à payer 25 000 FCFA');
  expect(activityText('Guest checked in to Room 3')).toBe('Arrivée enregistrée, chambre 3');
});

test('French texts are left as they are', () => {
  expect(alertTitle('Départ en retard')).toBe('Départ en retard');
  expect(activityText('Départ enregistré, chambre 2')).toBe('Départ enregistré, chambre 2');
});

test('room and user labels', () => {
  expect(roomLabel('3')).toBe('Chambre 3');
  expect(roomLabel('Not Assigned')).toBe('Non assignée');
  expect(roomLabel(null)).toBe('Non assignée');
  expect(userLabel('System')).toBe('Système');
});
