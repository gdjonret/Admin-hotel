// Details of the chosen room, with the one action it needs first.
import React from 'react';
import { MdClose } from 'react-icons/md';
import { formatFCFA, formatRoomType } from '../../lib/formatters';
import { stayOf, stayText } from '../reservations/bookings';
import { CLOSED, FREE, OCCUPIED, dayText } from './roomDay';

const NEXT_SHOWN = 4;

const actionsOf = ({ group, booking }, isAdmin) => [
  group === CLOSED ? { id: 'open', label: 'Remettre en service' }
    : booking ? { id: 'booking', label: 'Voir la réservation' }
      : { id: 'reserve', label: 'Nouvelle réservation' },
  isAdmin && { id: 'edit', label: 'Modifier la chambre' },
  ![OCCUPIED, CLOSED].includes(group) && { id: 'close', label: 'Mettre hors service' },
  isAdmin && !booking && { id: 'delete', label: 'Supprimer la chambre', danger: true }
];

export default function RoomPanel({ room, day, today, isAdmin, busy, onAction, onClose, titleRef }) {
  const { booking, upcoming, group, label, color } = day;
  const [main, ...others] = actionsOf(day, isAdmin);
  const about = [formatRoomType(room.type), `${formatFCFA(room.price)} la nuit`, `${room.capacity} personne${room.capacity > 1 ? 's' : ''}`];

  return (
    <section className="bk-panel" aria-label={`Chambre ${room.number}`}>
      <button type="button" className="bk-close" aria-label="Fermer les détails" onClick={onClose}>
        <MdClose size={22} />
      </button>
      <h2 ref={titleRef} tabIndex={-1}>Chambre {room.number}</h2>
      <p className="bk-home">{about.join(', ')}</p>

      <dl>
        <dt>Aujourd’hui</dt><dd className="bk-state bk-strong" style={{ '--dot': color }}>{label}</dd>
        {booking && <><dt>Client</dt><dd>{booking.guestName}</dd></>}
        {booking && <><dt>Séjour</dt><dd>{stayText(stayOf(booking), today)}</dd></>}
        {group === FREE && upcoming[0] && <><dt>Libre jusqu’au</dt><dd>{dayText(upcoming[0].checkInDate, today)}</dd></>}
      </dl>

      <div className="rm-next">
        <h3>Prochaines réservations</h3>
        {upcoming.length === 0 ? <p className="bk-home">Aucune</p> : (
          <dl>
            {upcoming.slice(0, NEXT_SHOWN).map((item) => (
              <React.Fragment key={item.id}><dt>{stayText(stayOf(item), today)}</dt><dd>{item.guestName}</dd></React.Fragment>
            ))}
          </dl>
        )}
        {upcoming.length > NEXT_SHOWN && <p className="bk-home">et {upcoming.length - NEXT_SHOWN} de plus</p>}
      </div>

      <button type="button" className="bk-primary" disabled={busy} onClick={() => onAction(main.id)}>{main.label}</button>
      <div className="bk-links">
        {others.filter(Boolean).map(({ id, label: text, danger }) => (
          <button key={id} type="button" className={danger ? 'bk-danger' : ''} disabled={busy} onClick={() => onAction(id)}>{text}</button>
        ))}
      </div>
    </section>
  );
}
