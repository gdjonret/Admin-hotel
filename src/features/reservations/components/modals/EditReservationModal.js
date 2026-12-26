// Changes to a booking. Once the guest has arrived, the stay itself can no longer change here.
import React, { useEffect, useState } from 'react';
import http from '../../../../api/http';
import FormWindow, { Section, showFirstError } from '../../../../components/forms/FormWindow';
import { DateField, PhoneField, SelectField, TextField } from '../../../../components/forms/fields';
import { addDaysYmd, todayYmdTZ } from '../../../../lib/dates';

const check = (form) => {
  const errors = {};
  if (!form.guestName?.trim()) errors.guestName = 'Entrez le nom du client';
  if (!form.email?.includes('@')) errors.email = 'Entrez une adresse e-mail complète';
  if (!form.checkIn) errors.checkIn = "Choisissez la date d'arrivée";
  if (!form.checkOut) errors.checkOut = 'Choisissez la date de départ';
  else if (form.checkIn && form.checkOut <= form.checkIn) errors.checkOut = "Le départ doit être après l'arrivée";
  if (!form.roomType) errors.roomType = 'Choisissez le type de chambre';
  return errors;
};

export default function EditReservationModal({ reservation, onClose, onSave, onAssignRoom }) {
  const [form, setForm] = useState({ ...reservation });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [types, setTypes] = useState([reservation.roomType].filter(Boolean));

  const locked = ['CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'].includes(reservation.status);
  const today = todayYmdTZ('Africa/Ndjamena');
  const typeChanged = form.roomType !== reservation.roomType;
  const changed = JSON.stringify(form) !== JSON.stringify(reservation);

  useEffect(() => {
    let active = true;
    http.get('/api/admin/room-types').then(({ data }) => {
      if (!active) return;
      const names = data.filter((type) => type.active).map((type) => type.name);
      setTypes(names.includes(reservation.roomType) || !reservation.roomType ? names : [reservation.roomType, ...names]);
    }).catch(() => {}); // the booked type stays in the list
    return () => { active = false; };
  }, [reservation.roomType]);

  const set = (name) => (value) => {
    setForm((before) => ({ ...before, [name]: value }));
    setErrors(({ [name]: fixed, ...others }) => others);
  };
  const field = (name) => ({ value: form[name], onChange: set(name), error: errors[name] });
  const people = (name) => ({
    value: form.guests?.[name],
    onChange: (value) => setForm((before) => ({ ...before, guests: { ...before.guests, [name]: value === '' ? '' : Number(value) } }))
  });

  // The room belongs to the former type: the server releases it
  const changeType = (roomType) => {
    set('roomType')(roomType);
    const same = roomType === reservation.roomType;
    setForm((before) => ({
      ...before, roomNumber: same ? reservation.roomNumber : null, roomId: same ? reservation.roomId : null
    }));
  };

  const save = async () => {
    const found = check(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      showFirstError();
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  };

  const room = () => {
    if (typeChanged) return <span className="fw-muted">À choisir après avoir enregistré</span>;
    return (
      <>
        <span>{form.roomNumber || 'À choisir'}</span>
        {!locked && (changed
          ? <span className="fw-muted">Enregistrez avant de la changer</span>
          : <button type="button" className="fw-link" onClick={onAssignRoom}>{form.roomNumber ? 'Changer' : 'Choisir'}</button>)}
      </>
    );
  };

  return (
    <FormWindow
      size="medium"
      title="Modifier la réservation"
      subtitle={[reservation.guestName, reservation.bookingReference].filter(Boolean).join(', ')}
      busy={saving}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <button type="button" className="fw-button" onClick={onClose} disabled={saving}>Annuler</button>
          <button type="submit" className="fw-button fw-primary" disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer les changements'}
          </button>
        </>
      )}
    >
      <Section title="Client">
        <div className="fw-stack">
          <TextField label="Nom complet" {...field('guestName')} />
          <div className="fw-grid fw-reach">
            <PhoneField label="Téléphone" {...field('phone')} />
            <TextField label="E-mail" type="email" {...field('email')} />
          </div>
        </div>
      </Section>

      <Section title="Séjour">
        <div className="fw-grid">
          <DateField label="Arrivée" min={today} disabled={locked} {...field('checkIn')} />
          <DateField label="Départ" alignRight min={addDaysYmd(form.checkIn || today, 1)} disabled={locked} {...field('checkOut')} />
          <SelectField label="Type de chambre" disabled={locked} {...field('roomType')} onChange={changeType}
            options={types.map((name) => [name, name.trim()])} />
          <div className="fw-field">
            <span className="fw-label">Chambre</span>
            <div className="fw-line" style={{ minHeight: 46 }}>{room()}</div>
          </div>
          <TextField label="Adultes" type="number" min={1} inputMode="numeric" {...people('adults')} />
          <TextField label="Enfants" type="number" min={0} inputMode="numeric" {...people('kids')} />
        </div>
        {locked && (
          <p className="fw-note">
            {reservation.status === 'CHECKED_IN' ? 'Le client est déjà arrivé' : 'Cette réservation est terminée'} : les dates et la chambre ne peuvent plus être modifiées ici.
          </p>
        )}
      </Section>

      <Section title="Adresse et demande">
        <div className="fw-stack">
          <div className="fw-grid">
            <TextField label="Pays" {...field('country')} />
            <TextField label="Ville" {...field('city')} />
            <TextField label="Code postal" {...field('zipCode')} />
          </div>
          <TextField label="Demande spéciale" multiline placeholder="Exemple : arrivée tard le soir" {...field('specialRequest')} />
        </div>
      </Section>
    </FormWindow>
  );
}
