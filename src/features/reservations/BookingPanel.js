// Details of the chosen booking, with the one action it needs first.
import React from 'react';
import { MdClose } from 'react-icons/md';
import { addDaysYmd } from '../../lib/dates';
import { formatCountry, formatFCFA, formatPhone, formatRoomType } from '../../lib/formatters';
import { canRestore, extraNightsOf, lateText, nightsText, statusOf, stayOf, stayText } from './bookings';

const absentText = (booking, today) => {
  const deadline = stayText([addDaysYmd(booking.checkInDate, 1), addDaysYmd(booking.checkInDate, 1)], today);
  const reason = `Son arrivée n’a pas été enregistrée avant le ${deadline} à midi.`;
  return canRestore(booking)
    ? `${reason} Si le client est venu, restaurez la réservation, puis enregistrez son arrivée.`
    : `${reason} Le délai de 24 heures pour restaurer la réservation est passé.`;
};

/** Which buttons fit the booking: the first is the main one. */
const actionsOf = (booking, { isAdmin, payable }) => {
  const payments = { id: 'payments', label: payable ? 'Enregistrer un paiement' : 'Voir les paiements' };
  const edit = { id: 'edit', label: 'Modifier la réservation' };
  const room = { id: 'room', label: booking.roomNumber ? 'Changer de chambre' : 'Choisir une chambre' };
  const cancel = { id: 'cancel', label: 'Annuler la réservation', danger: true };
  const details = { id: 'details', label: 'Voir tous les détails' };
  const remove = isAdmin && { id: 'delete', label: 'Supprimer définitivement', danger: true };

  switch (booking.status) {
    case 'PENDING':
      return [{ id: 'confirm', label: 'Confirmer la réservation' }, room, edit, details, cancel];
    case 'CONFIRMED':
      return [{ id: 'checkin', label: "Enregistrer l’arrivée" }, isAdmin && payments, room, edit, details, cancel];
    case 'CHECKED_IN':
      return [{ id: 'checkout', label: 'Enregistrer le départ' }, isAdmin && payments,
        { id: 'charge', label: 'Ajouter des frais' }, { id: 'receipt', label: 'Voir le reçu' }, edit, details];
    case 'CHECKED_OUT':
      return [{ id: 'receipt', label: 'Voir le reçu' }, { ...payments, label: 'Voir les paiements' }, details];
    case 'NO_SHOW':
      return [canRestore(booking) && { id: 'restore', label: 'Restaurer la réservation' }, details, remove];
    default:
      return [null, details, remove];
  }
};

/** total: with the nights of a late departure; recorded: what the server lets the guest pay before the departure. */
export default function BookingPanel({ booking, today, total, recorded, isAdmin, busy, onAction, onClose, titleRef }) {
  const paid = Number(booking.amountPaid || 0);
  const balance = Math.max(0, total - paid);
  const closed = ['CANCELLED', 'NO_SHOW'].includes(booking.status);
  const [main, ...others] = actionsOf(booking, { isAdmin, payable: recorded > paid });
  const status = statusOf(booking, today);
  const stay = stayOf(booking);
  const home = [booking.city?.trim(), formatCountry(booking.country)].filter(Boolean).join(', ');
  const room = [booking.roomNumber, formatRoomType(booking.roomType)].filter(Boolean).join(', ');

  return (
    <section className="bk-panel" aria-label={`Réservation de ${booking.guestName}`}>
      <button type="button" className="bk-close" aria-label="Fermer les détails" onClick={onClose}>
        <MdClose size={22} />
      </button>
      <h2 ref={titleRef} tabIndex={-1}>{booking.guestName || 'Client'}</h2>
      {booking.guestPhone && <p className="bk-phone"><a href={`tel:${booking.guestPhone}`}>{formatPhone(booking.guestPhone)}</a></p>}
      {home && <p className="bk-home">{home}</p>}

      <dl>
        <dt>Statut</dt><dd className="bk-state bk-strong" style={{ '--dot': status.color }}>{status.label}</dd>
        <dt>{closed ? 'Séjour prévu' : 'Séjour'}</dt>
        <dd>{[stayText(stay, today), nightsText(stay)].filter(Boolean).join(', ')}</dd>
        <dt>Chambre</dt><dd>{!booking.roomNumber && !closed ? `À choisir, ${room}` : room}</dd>
        <dt>Référence</dt><dd>{booking.bookingReference || '—'}</dd>
        {closed && <><dt>Total</dt><dd>{formatFCFA(total)}</dd></>}
        {closed && paid > 0 && <><dt>Payé</dt><dd>{formatFCFA(paid)}</dd></>}
      </dl>
      {!closed && (
        <dl className="bk-money">
          <dt>Total</dt><dd>{formatFCFA(total)}</dd>
          <dt>Payé</dt><dd>{formatFCFA(paid)}</dd>
          <dt className="bk-strong">Reste</dt><dd className="bk-strong">{formatFCFA(balance)}</dd>
        </dl>
      )}
      {extraNightsOf(booking, today) > 0 && <p className="bk-late">{lateText(booking.checkOutDate, today)}</p>}
      {booking.specialRequests?.trim() && (
        <div className="bk-request">
          <h3>Demande spéciale</h3>
          <p>{booking.specialRequests.trim()}</p>
        </div>
      )}
      {booking.status === 'NO_SHOW' && <p className="bk-note">{absentText(booking, today)}</p>}

      {main && (
        <button type="button" className="bk-primary" disabled={busy} onClick={() => onAction(main.id, booking)}>
          {main.label}
        </button>
      )}
      <div className="bk-links">
        {others.filter(Boolean).map(({ id, label, danger }) => (
          <button key={id} type="button" className={danger ? 'bk-danger' : ''} disabled={busy}
            onClick={() => onAction(id, booking)}>
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
