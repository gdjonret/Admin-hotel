// Details of the chosen employee.
import React from 'react';
import { MdClose } from 'react-icons/md';
import { formatFCFA, formatPhone } from '../../lib/formatters';
import { hiredText, nameOf, statusOf } from './staffList';

export default function StaffPanel({ person, busy, onEdit, onDelete, onClose, titleRef }) {
  return (
    <aside className="bk-panel" aria-label={`Employé ${nameOf(person)}`}>
      <button type="button" className="bk-close" aria-label="Fermer les détails" onClick={onClose}>
        <MdClose size={22} />
      </button>
      <h2 ref={titleRef} tabIndex={-1}>{nameOf(person)}</h2>
      {person.phone && <p className="bk-phone"><a href={`tel:${person.phone.replace(/[^\d+]/g, '')}`}>{formatPhone(person.phone)}</a></p>}
      {person.email && <p className="bk-home">{person.email}</p>}

      <dl>
        <dt>Poste</dt><dd className="bk-strong">{person.position}</dd>
        <dt>Statut</dt><dd>{statusOf(person).label}</dd>
        <dt>Embauche</dt><dd>{hiredText(person.joinDate)}</dd>
        <dt>Salaire</dt><dd>{person.salary == null ? '—' : formatFCFA(person.salary)}</dd>
      </dl>

      <button type="button" className="bk-primary" disabled={busy} onClick={onEdit}>Modifier</button>
      <div className="bk-links">
        <button type="button" className="bk-danger" disabled={busy} onClick={onDelete}>Supprimer</button>
      </div>
    </aside>
  );
}
