// Add or change an employee.
import React, { useId, useState } from 'react';
import FormWindow, { Section, showFirstError } from '../../components/forms/FormWindow';
import { DateField, MoneyField, PhoneField, TextField } from '../../components/forms/fields';
import { todayYmdTZ } from '../../lib/dates';
import { reasonOf } from '../reservations/bookings';
import { STATUS } from './staffList';

const check = (form, before) => {
  const digits = form.phone.replace(/\D/g, '');
  // A number recorded long ago can stay as it is
  const kept = before && before.phone && before.phone === form.phone;
  return {
    ...(!form.firstName.trim() && { firstName: 'Entrez le prénom' }),
    ...(!form.lastName.trim() && { lastName: 'Entrez le nom' }),
    ...(!kept && (digits.length < 10 || digits.length > 15) && { phone: 'Entrez un numéro complet, avec le code du pays' }),
    ...(form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()) && { email: 'Entrez une adresse e-mail complète' }),
    ...(!form.position.trim() && { position: 'Entrez le poste' }),
    ...(!form.joinDate && { joinDate: "Choisissez la date d’embauche" })
  };
};

/** Without a person, the window adds one. positions: the jobs already used, offered while typing. */
export default function StaffForm({ person, positions, onSave, onClose }) {
  const jobs = useId();
  const [form, setForm] = useState(() => ({
    firstName: person?.firstName || '',
    lastName: person?.lastName || '',
    phone: person?.phone || '',
    email: person?.email || '',
    position: person?.position || '',
    salary: person?.salary ?? '',
    joinDate: person?.joinDate || todayYmdTZ('Africa/Ndjamena'),
    status: person?.status || 'Active'
  }));
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (name) => (value) => {
    setForm((before) => ({ ...before, [name]: value }));
    setErrors(({ [name]: fixed, ...others }) => others);
  };
  const field = (name) => ({ value: form[name], error: errors[name], onChange: set(name) });

  const save = async () => {
    const found = check(form, person);
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length > 0) {
      showFirstError();
      return;
    }
    setSaving(true);
    try {
      await onSave({ ...form, email: form.email.trim() || null, salary: form.salary === '' ? null : form.salary });
    } catch (error) {
      setProblem(reasonOf(error, "L’employé n’a pas pu être enregistré. Veuillez réessayer."));
      setSaving(false);
    }
  };

  return (
    <FormWindow
      size="medium"
      title={person ? "Modifier l’employé" : 'Ajouter un employé'}
      error={problem}
      busy={saving}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <button type="button" className="fw-button" onClick={onClose} disabled={saving}>Annuler</button>
          <button type="submit" className="fw-button fw-primary" disabled={saving}>
            {saving ? 'Enregistrement…' : person ? 'Enregistrer' : 'Ajouter'}
          </button>
        </>
      )}
    >
      <Section>
        <div className="fw-grid fw-contact">
          <TextField label="Prénom" maxLength={80} autoComplete="off" {...field('firstName')} />
          <TextField label="Nom" maxLength={80} autoComplete="off" {...field('lastName')} />
          <PhoneField label="Téléphone" {...field('phone')} />
          <TextField label="E-mail" optional type="email" maxLength={160} autoComplete="off" {...field('email')} />
        </div>
      </Section>
      <Section title="Travail">
        <div className="fw-stack">
          <div className="fw-grid">
            <TextField label="Poste" maxLength={100} autoComplete="off" list={jobs} {...field('position')} />
            <MoneyField label="Salaire (FCFA)" optional {...field('salary')} />
            <DateField label="Date d’embauche" chooseYear {...field('joinDate')} />
          </div>
          <datalist id={jobs}>{positions.map((position) => <option key={position} value={position} />)}</datalist>
          <div className="fw-field">
            <span className="fw-label" id={`${jobs}-status`}>Situation</span>
            <div className="fw-segments" role="group" aria-labelledby={`${jobs}-status`}>
              {Object.entries(STATUS).map(([id, { label }]) => (
                <button key={id} type="button" aria-pressed={form.status === id} onClick={() => set('status')(id)}>{label}</button>
              ))}
            </div>
          </div>
        </div>
      </Section>
    </FormWindow>
  );
}
