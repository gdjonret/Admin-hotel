// Add or change a client.
import React, { useState } from 'react';
import FormWindow, { Section, showFirstError } from '../../components/forms/FormWindow';
import { PhoneField, TextField } from '../../components/forms/fields';
import { formatCountry } from '../../lib/formatters';
import { reasonOf } from '../reservations/bookings';

const FIELDS = ['firstName', 'lastName', 'phone', 'email', 'city', 'country', 'zipCode'];

const check = (form, before) => {
  const digits = form.phone.replace(/\D/g, '');
  // A client recorded long ago may have a single name or a short number: it can stay
  const kept = (name) => before && (before[name] || '') === form[name];
  return {
    ...(!form.firstName.trim() && { firstName: 'Entrez le prénom' }),
    ...(!form.lastName.trim() && { lastName: 'Entrez le nom' }),
    ...(!kept('phone') && (digits.length < 10 || digits.length > 15) && { phone: 'Entrez un numéro complet, avec le code du pays' }),
    ...(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()) && { email: 'Entrez une adresse e-mail complète' })
  };
};

/** Without a guest, the window adds one. onSave rejects when the server refuses. */
export default function GuestForm({ guest, onSave, onClose }) {
  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(FIELDS.map((name) => [name, guest?.[name] || ''])), country: formatCountry(guest?.country)
  }));
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  const field = (name) => ({
    value: form[name],
    error: errors[name],
    onChange: (value) => {
      setForm((before) => ({ ...before, [name]: value }));
      setErrors(({ [name]: fixed, ...others }) => others);
    }
  });

  const save = async () => {
    const found = check(form, guest);
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length > 0) {
      showFirstError();
      return;
    }
    setSaving(true);
    try {
      const values = Object.fromEntries(FIELDS.map((name) => [name, form[name].trim() || null]));
      // The same country keeps the way it was saved
      if (form.country === formatCountry(guest?.country)) values.country = guest?.country || null;
      await onSave(values);
    } catch (error) {
      setProblem(reasonOf(error, "Le client n’a pas pu être enregistré. Veuillez réessayer."));
      setSaving(false);
    }
  };

  return (
    <FormWindow
      size="medium"
      title={guest ? 'Modifier le client' : 'Ajouter un client'}
      subtitle={guest && 'Ses réservations seront aussi mises à jour.'}
      error={problem}
      busy={saving}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <button type="button" className="fw-button" onClick={onClose} disabled={saving}>Annuler</button>
          <button type="submit" className="fw-button fw-primary" disabled={saving}>
            {saving ? 'Enregistrement…' : guest ? 'Enregistrer' : 'Ajouter le client'}
          </button>
        </>
      )}
    >
      <Section>
        <div className="fw-grid fw-contact">
          <TextField label="Prénom" maxLength={80} autoComplete="off" {...field('firstName')} />
          <TextField label="Nom" maxLength={80} autoComplete="off" {...field('lastName')} />
          <PhoneField label="Téléphone" {...field('phone')} />
          <TextField label="E-mail" type="email" maxLength={160} autoComplete="off" {...field('email')} />
        </div>
      </Section>
      <Section title="Adresse">
        <div className="fw-grid">
          <TextField label="Ville" optional maxLength={100} autoComplete="off" {...field('city')} />
          <TextField label="Pays" optional maxLength={100} autoComplete="off" {...field('country')} />
        </div>
      </Section>
    </FormWindow>
  );
}
