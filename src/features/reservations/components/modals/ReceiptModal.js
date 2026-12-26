// Receipt of a stay, ready to print.
import React from 'react';
import FormWindow, { Lines, Section, Total } from '../../../../components/forms/FormWindow';
import { useRooms } from '../../../../context/RoomContext';
import { useTaxCalculation } from '../../../../hooks/useTaxCalculation';
import { todayYmdTZ } from '../../../../lib/dates';
import { formatFCFA, formatPaymentMethod, formatPhone, formatRoomType } from '../../../../lib/formatters';
import { invoiceOf, stayOf, stayText } from '../../bookings';
import './receipt-modal.css';

export default function ReceiptModal({ reservation, onClose }) {
  const { calculateTaxes } = useTaxCalculation();
  const { getRoomPrice } = useRooms();
  const { rows, total, paid, left } = invoiceOf(reservation, calculateTaxes, getRoomPrice, todayYmdTZ('Africa/Ndjamena'));
  const day = new Date().toLocaleDateString('fr-FR', { timeZone: 'Africa/Ndjamena', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <FormWindow
      title="Reçu"
      subtitle={reservation.bookingReference}
      className="receipt"
      closeOutside
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="fw-button" onClick={onClose}>Fermer</button>
          <button type="button" className="fw-button fw-primary" onClick={() => window.print()}>Imprimer</button>
        </>
      )}
    >
      <Section>
        <p className="receipt-hotel">Hôtel Le Process</p>
        <p className="fw-muted">Quartier Dembé, BP 4553, N’Djamena, Tchad<br />+235 66 42 51 69 / +235 68 10 07 96</p>
      </Section>
      <Section>
        <Lines rows={[
          ['Client', reservation.guestName],
          reservation.guestPhone && ['Téléphone', formatPhone(reservation.guestPhone)],
          reservation.guestEmail && ['E-mail', reservation.guestEmail],
          ['Chambre', [reservation.roomNumber, formatRoomType(reservation.roomType)].filter(Boolean).join(', ')],
          ['Séjour', stayText(stayOf(reservation), '')],
          ['Date du reçu', day]
        ]} />
      </Section>
      <Section>
        <Lines rows={rows} />
        <Total label="Total" value={formatFCFA(total)} />
      </Section>
      <Section>
        <Lines rows={[
          ['Payé', formatFCFA(paid)],
          paid > 0 && reservation.paymentMethod && ['Mode de paiement', formatPaymentMethod(reservation.paymentMethod)],
          ['Reste', formatFCFA(left)]
        ]} />
        <p className="fw-muted receipt-thanks">Merci de votre visite.</p>
      </Section>
    </FormWindow>
  );
}
