// Everything known about a booking.
import React from 'react';
import FormWindow, { Lines, Section, Total } from '../../../../components/forms/FormWindow';
import { useRooms } from '../../../../context/RoomContext';
import { useTaxCalculation } from '../../../../hooks/useTaxCalculation';
import { parseYmd, todayYmdTZ } from '../../../../lib/dates';
import { formatCountry, formatFCFA, formatPaymentMethod, formatPhone, formatRoomType } from '../../../../lib/formatters';
import { invoiceOf, momentText, statusOf, stayOf } from '../../bookings';

const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;
const hour = (value) => (value ? `, ${String(value).slice(0, 5)}` : '');

export default function ViewReservationModal({ reservation, onClose, action }) {
  const { calculateTaxes } = useTaxCalculation();
  const { getRoomPrice } = useRooms();
  const today = todayYmdTZ('Africa/Ndjamena');
  const { status, roomNumber, kids, adults } = reservation;
  const closed = ['CANCELLED', 'NO_SHOW'].includes(status);
  const { rows, total, paid, left } = invoiceOf(reservation, calculateTaxes, getRoomPrice);
  const [arrival, departure] = stayOf(reservation);
  const dayText = (ymd) => (ymd ? parseYmd(ymd).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', ...(ymd.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' })
  }) : '—');

  return (
    <FormWindow
      title={reservation.guestName || 'Client'}
      subtitle={[reservation.bookingReference, statusOf(reservation, today).label.toLowerCase()].filter(Boolean).join(', ')}
      closeOutside
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="fw-button" onClick={onClose}>Fermer</button>
          {action && <button type="button" className="fw-button fw-primary" onClick={action.run}>{action.label}</button>}
        </>
      )}
    >
      {closed && (
        <Section>
          <p>{reservation.cancellationReason || (status === 'NO_SHOW'
            ? "L'arrivée n'a pas été enregistrée dans les 24 heures suivant midi, le jour prévu."
            : 'Cette réservation a été annulée.')}</p>
        </Section>
      )}
      <Section title="Client">
        <Lines rows={[
          ['Téléphone', formatPhone(reservation.guestPhone) || '—'],
          ['E-mail', reservation.guestEmail || '—'],
          reservation.country && ['Pays', formatCountry(reservation.country)],
          reservation.city && ['Ville', reservation.city],
          reservation.zipCode && ['Code postal', reservation.zipCode],
          ['Personnes', [adults > 0 && plural(adults, 'adulte'), kids > 0 && plural(kids, 'enfant')].filter(Boolean).join(', ') || '—']
        ]} />
      </Section>
      <Section title={closed ? 'Séjour prévu' : 'Séjour'}>
        <Lines rows={[
          ['Arrivée', dayText(arrival) + (reservation.checkedInAt ? hour(reservation.checkInTime) : '')],
          ['Départ', dayText(departure) + (reservation.checkedOutAt ? hour(reservation.checkOutTime) : '')],
          ['Chambre', [roomNumber || (closed ? '' : 'à choisir'), formatRoomType(reservation.roomType).trim()].filter(Boolean).join(', ')]
        ]} />
      </Section>
      {reservation.specialRequests && <Section title="Demande spéciale"><p className="fw-text">{reservation.specialRequests}</p></Section>}
      {reservation.internalNotes && <Section title="Note interne"><p className="fw-text">{reservation.internalNotes}</p></Section>}
      <Section title="Facture">
        {closed ? (
          <Lines rows={[['Total prévu', formatFCFA(total)], paid > 0 && ['Payé', formatFCFA(paid)], ['À payer', 'Rien, le séjour n\'a pas eu lieu']]} />
        ) : (
          <>
            <Lines rows={[...rows, ['Total', formatFCFA(total)], ['Payé', formatFCFA(paid)],
              paid > 0 && reservation.paymentMethod && ['Mode de paiement', formatPaymentMethod(reservation.paymentMethod)]]} />
            <Total label="Reste" value={formatFCFA(left)} />
          </>
        )}
      </Section>
      <Section title="Historique">
        <Lines rows={[
          ['Réservation créée', momentText(reservation.createdAt, today)],
          reservation.confirmedAt && ['Confirmée', momentText(reservation.confirmedAt, today)],
          reservation.checkedInAt && ['Arrivée enregistrée', momentText(reservation.checkedInAt, today)],
          reservation.checkedOutAt && ['Départ enregistré', momentText(reservation.checkedOutAt, today)],
          reservation.cancelledAt && [status === 'NO_SHOW' ? 'Client absent' : 'Annulée', momentText(reservation.cancelledAt, today)]
        ]} />
      </Section>
    </FormWindow>
  );
}
