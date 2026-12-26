// Adds an extra charge to the bill of a guest who is staying.
import React, { useState } from 'react';
import FormWindow, { Section, Total, showFirstError } from '../../../../components/forms/FormWindow';
import { MoneyField, SelectField, TextField } from '../../../../components/forms/fields';
import { formatFCFA } from '../../../../lib/formatters';

const CATEGORIES = [
  ['ROOM_SERVICE', 'Service en chambre'],
  ['RESTAURANT', 'Restaurant'],
  ['MINIBAR', 'Minibar'],
  ['LAUNDRY', 'Blanchisserie'],
  ['PARKING', 'Parking'],
  ['PHONE', 'Téléphone'],
  ['DAMAGE', 'Dommage ou perte'],
  ['OTHER', 'Autre']
];

export default function ChargeModal({ reservation, total = 0, onClose, onSubmit }) {
  const [form, setForm] = useState({ amount: '', description: '', category: 'ROOM_SERVICE' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const field = (name) => ({
    value: form[name],
    error: errors[name],
    onChange: (value) => {
      setForm({ ...form, [name]: value });
      setErrors(({ [name]: fixed, ...others }) => others);
    }
  });

  const save = async () => {
    const found = {};
    if (!(form.amount > 0)) found.amount = 'Entrez un montant supérieur à zéro';
    if (!form.description.trim()) found.description = 'Entrez une description';
    setErrors(found);
    if (Object.keys(found).length > 0) {
      showFirstError();
      return;
    }
    setSaving(true);
    try {
      await onSubmit({ ...form, description: form.description.trim() });
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormWindow
      title="Ajouter des frais"
      subtitle={[reservation.guestName, reservation.roomNumber && `chambre ${reservation.roomNumber}`].filter(Boolean).join(', ')}
      busy={saving}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <button type="button" className="fw-button" onClick={onClose} disabled={saving}>Annuler</button>
          <button type="submit" className="fw-button fw-primary" disabled={saving}>{saving ? 'Ajout en cours…' : 'Ajouter les frais'}</button>
        </>
      )}
    >
      <Section>
        <div className="fw-stack">
          <div className="fw-grid">
            <SelectField label="Catégorie" options={CATEGORIES} {...field('category')} />
            <MoneyField label="Montant (FCFA)" {...field('amount')} />
          </div>
          <TextField label="Description" placeholder="Exemple : petit-déjeuner pour 2" {...field('description')} />
        </div>
        <Total label="Nouveau total" value={formatFCFA(Number(total) + (Number(form.amount) || 0))} />
      </Section>
    </FormWindow>
  );
}
