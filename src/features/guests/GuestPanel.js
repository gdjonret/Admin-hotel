// Details of the chosen client, with their bookings.
import React, { useState } from 'react';
import { MdClose } from 'react-icons/md';
import { formatFCFA, formatPhone } from '../../lib/formatters';
import { statusOf, stayOf, stayText } from '../reservations/bookings';
import { nameOf, placeOf } from './guestStays';

const SHOWN = 4;

export default function GuestPanel({ guest, standing, today, canDelete, busy, onOpen, onAction, onClose, titleRef }) {
  const [all, setAll] = useState(false);
  const { bookings, label, color, room, stays, due } = standing;

  return (
    <section className="bk-panel" aria-label={`Client ${nameOf(guest)}`}>
      <button type="button" className="bk-close" aria-label="Fermer les détails" onClick={onClose}>
        <MdClose size={22} />
      </button>
      <h2 ref={titleRef} tabIndex={-1}>{nameOf(guest)}</h2>
      {guest.phone && <p className="bk-phone"><a href={`tel:${guest.phone.replace(/[^\d+]/g, '')}`}>{formatPhone(guest.phone)}</a></p>}
      <p className="bk-home">{guest.email}</p>
      {placeOf(guest) && <p className="bk-home">{placeOf(guest)}</p>}

      <dl>
        <dt>Aujourd’hui</dt><dd className="bk-state bk-strong" style={{ '--dot': color }}>{label}</dd>
        {room && <><dt>Chambre</dt><dd>{room}</dd></>}
        <dt>Séjours terminés</dt><dd>{stays}</dd>
        <dt>Reste à payer</dt><dd className={due > 0 ? 'bk-strong' : ''}>{due > 0 ? formatFCFA(due) : 'Rien'}</dd>
      </dl>

      <div className="cl-bookings">
        <h3>Réservations</h3>
        {bookings.length === 0 ? <p className="bk-home">Aucune</p> : (
          <ul>
            {bookings.slice(0, all ? undefined : SHOWN).map((booking) => {
              const state = statusOf(booking, today);
              return (
                <li key={booking.id}>
                  <button type="button" onClick={() => onOpen(booking)}>
                    <span>{stayText(stayOf(booking), today)}</span>
                    <span className="bk-state" style={{ '--dot': state.color }}>{state.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {!all && bookings.length > SHOWN && (
          <button type="button" className="cl-all" onClick={() => setAll(true)}>Voir les {bookings.length} réservations</button>
        )}
      </div>

      <button type="button" className="bk-primary" disabled={busy} onClick={() => onAction('reserve')}>Nouvelle réservation</button>
      <div className="bk-links">
        <button type="button" disabled={busy} onClick={() => onAction('edit')}>Modifier le client</button>
        {canDelete && <button type="button" className="bk-danger" disabled={busy} onClick={() => onAction('delete')}>Supprimer le client</button>}
      </div>
    </section>
  );
}
