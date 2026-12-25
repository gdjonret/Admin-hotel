// Add or change an account, and the window that changes a password.
import React, { useState } from 'react';
import FormWindow, { Section, showFirstError } from '../../components/forms/FormWindow';
import { TextField } from '../../components/forms/fields';
import { reasonOf } from '../reservations/bookings';
import { ROLES, checkAccount, checkPassword, nameOf } from './accounts';

const useForm = (start, check, onSave, failed) => {
  const [form, setForm] = useState(start);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (name) => (value) => {
    setForm((before) => ({ ...before, [name]: value }));
    setErrors(({ [name]: fixed, ...others }) => others);
  };
  const save = async () => {
    const found = check(form);
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length > 0) {
      showFirstError();
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
    } catch (error) {
      setProblem(reasonOf(error, failed));
      setSaving(false);
    }
  };
  return { form, set, save, saving, problem, field: (name) => ({ value: form[name], error: errors[name], onChange: set(name) }) };
};

const Buttons = ({ saving, label, onClose }) => (
  <>
    <button type="button" className="fw-button" onClick={onClose} disabled={saving}>Annuler</button>
    <button type="submit" className="fw-button fw-primary" disabled={saving}>{saving ? 'Enregistrement…' : label}</button>
  </>
);

/** Without an account, the window adds one. isMe: people cannot change their own role. */
export default function AccountForm({ account, isMe, onSave, onClose }) {
  const { form, set, save, saving, problem, field } = useForm({
    firstName: account?.firstName || '',
    lastName: account?.lastName || '',
    username: account?.username || '',
    email: account?.email || '',
    role: account?.role || 'RECEPTIONIST',
    password: ''
  }, (values) => ({ ...checkAccount(values), ...(!account && checkPassword(values.password)) }), onSave,
  "Le compte n'a pas pu être enregistré. Veuillez réessayer.");

  return (
    <FormWindow
      size="medium"
      title={account ? 'Modifier le compte' : 'Ajouter un compte'}
      error={problem}
      busy={saving}
      onClose={onClose}
      onSubmit={save}
      footer={<Buttons saving={saving} label={account ? 'Enregistrer' : 'Ajouter le compte'} onClose={onClose} />}
    >
      <Section>
        <div className="fw-grid fw-contact">
          <TextField label="Prénom" maxLength={50} autoComplete="off" {...field('firstName')} />
          <TextField label="Nom" maxLength={50} autoComplete="off" {...field('lastName')} />
          <TextField label="Nom d'utilisateur" help="Pour se connecter" maxLength={50} autoComplete="off" autoCapitalize="none" {...field('username')} />
          <TextField label="E-mail" type="email" maxLength={100} autoComplete="off" {...field('email')} />
          {!account && (
            <TextField label="Mot de passe" type="password" help="Au moins 8 caractères" maxLength={72} autoComplete="new-password" {...field('password')} />
          )}
        </div>
      </Section>
      <Section title="Rôle">
        {isMe ? <p>{ROLES[form.role]?.label}. Vous ne pouvez pas changer votre propre rôle.</p> : (
          <>
            <div className="fw-segments ac-roles" role="group" aria-label="Rôle">
              {Object.entries(ROLES).map(([id, { label }]) => (
                <button key={id} type="button" aria-pressed={form.role === id} onClick={() => set('role')(id)}>{label}</button>
              ))}
            </div>
            <p className="fw-muted">{ROLES[form.role]?.detail}</p>
          </>
        )}
      </Section>
    </FormWindow>
  );
}

export function PasswordWindow({ account, onSave, onClose }) {
  const { save, saving, problem, field } = useForm({ password: '', again: '' }, ({ password, again }) => {
    const short = checkPassword(password);
    return short.password || password === again ? short : { again: 'Les deux mots de passe sont différents' };
  }, ({ password }) => onSave(password), "Le mot de passe n'a pas pu être changé. Veuillez réessayer.");

  return (
    <FormWindow
      size="small"
      title="Changer le mot de passe"
      subtitle={nameOf(account)}
      error={problem}
      busy={saving}
      onClose={onClose}
      onSubmit={save}
      footer={<Buttons saving={saving} label="Enregistrer" onClose={onClose} />}
    >
      <Section>
        <div className="fw-stack">
          <TextField label="Nouveau mot de passe" type="password" help="Au moins 8 caractères" maxLength={72} autoComplete="new-password" {...field('password')} />
          <TextField label="Le même, encore une fois" type="password" maxLength={72} autoComplete="new-password" {...field('again')} />
        </div>
      </Section>
    </FormWindow>
  );
}
