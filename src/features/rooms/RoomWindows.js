// The windows of the Chambres page: add or change a room, close it, delete it.
import React, { useEffect, useState } from 'react';
import http from '../../api/http';
import FormWindow, { QuestionWindow, Section, showFirstError } from '../../components/forms/FormWindow';
import { SelectField, TextField } from '../../components/forms/fields';
import { formatFCFA, formatRoomType } from '../../lib/formatters';
import { reasonOf, stayText } from '../reservations/bookings';

/** Without a room, the window adds one. onSave rejects when the server refuses. */
export function RoomForm({ room, onSave, onClose }) {
  const [number, setNumber] = useState(room?.number || '');
  const [typeId, setTypeId] = useState(room ? String(room.roomTypeId) : '');
  const [types, setTypes] = useState([]);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    http.get('/api/admin/room-types')
      .then(({ data }) => setTypes(data))
      .catch(() => setProblem("Les types de chambres n’ont pas pu être chargés. Fermez cette fenêtre, puis réessayez."));
  }, []);

  const save = async () => {
    const found = {
      ...(!number.trim() && { number: 'Entrez le numéro de la chambre' }),
      ...(!typeId && { type: 'Choisissez un type de chambre' })
    };
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length > 0) {
      showFirstError();
      return;
    }
    setSaving(true);
    try {
      await onSave({ number: number.trim(), roomTypeId: Number(typeId) });
    } catch (error) {
      setProblem(reasonOf(error, "La chambre n’a pas pu être enregistrée. Veuillez réessayer."));
      setSaving(false);
    }
  };

  return (
    <FormWindow
      title={room ? `Modifier la chambre ${room.number}` : 'Ajouter une chambre'}
      error={problem}
      busy={saving}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <button type="button" className="fw-button" onClick={onClose} disabled={saving}>Annuler</button>
          <button type="submit" className="fw-button fw-primary" disabled={saving || types.length === 0}>
            {saving ? 'Enregistrement…' : room ? 'Enregistrer' : 'Ajouter la chambre'}
          </button>
        </>
      )}
    >
      <Section>
        <div className="fw-stack">
          <TextField label="Numéro" placeholder="Exemple : 023" maxLength={16} autoComplete="off" value={number} error={errors.number}
            onChange={(value) => { setNumber(value); setErrors({ ...errors, number: undefined }); }} />
          <SelectField label="Type de chambre" value={typeId} error={errors.type}
            onChange={(value) => { setTypeId(value); setErrors({ ...errors, type: undefined }); }}
            options={[...(typeId ? [] : [['', 'Choisir']]), ...types.map((type) => [
              String(type.id), `${formatRoomType(type.name)}, ${formatFCFA(type.baseRate)} la nuit`
            ])]} />
        </div>
      </Section>
    </FormWindow>
  );
}

const comingOf = ({ booking, upcoming }) => [booking, ...upcoming].filter(Boolean);

const Coming = ({ list, today }) => (
  <ul className="rm-coming">
    {list.map((item) => <li key={item.id}><b>{item.guestName}</b>, {stayText([item.checkInDate, item.checkOutDate], today)}</li>)}
  </ul>
);

export function CloseQuestion({ room, day, today, onConfirm, onCancel }) {
  const list = comingOf(day);
  return (
    <QuestionWindow title={`Mettre la chambre ${room.number} hors service ?`} confirmText="Mettre hors service"
      onConfirm={onConfirm} onCancel={onCancel}>
      <p>Elle ne pourra plus être réservée, sur le site et à la réception, jusqu’à ce que vous la remettiez en service.</p>
      {list.length > 0 && (
        <>
          <p className="rm-space">{list.length > 1
            ? 'Des réservations sont déjà prévues dans cette chambre. Il faudra leur choisir une autre chambre :'
            : 'Une réservation est déjà prévue dans cette chambre. Il faudra lui choisir une autre chambre :'}</p>
          <Coming list={list} today={today} />
        </>
      )}
    </QuestionWindow>
  );
}

export function DeleteQuestion({ room, day, today, onConfirm, onCancel }) {
  const list = comingOf(day);
  if (list.length > 0) {
    return (
      <FormWindow size="question" title={`La chambre ${room.number} ne peut pas être supprimée`} onClose={onCancel}
        footer={<button type="button" className="fw-button fw-primary" onClick={onCancel}>J’ai compris</button>}>
        <Section>
          <p>Elle a encore {list.length > 1 ? 'des réservations' : 'une réservation'}. Choisissez d’abord une autre chambre pour :</p>
          <Coming list={list} today={today} />
        </Section>
      </FormWindow>
    );
  }
  return (
    <QuestionWindow danger title={`Supprimer la chambre ${room.number} ?`} confirmText="Supprimer" onConfirm={onConfirm} onCancel={onCancel}>
      <p>Elle disparaîtra de la liste et ne pourra plus être réservée. Les anciens séjours restent enregistrés.</p>
    </QuestionWindow>
  );
}
