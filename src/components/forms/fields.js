// The fields shared by every form, with their label, their help and their error.
import React, { useId, useLayoutEffect, useRef } from 'react';
import DatePicker, { registerLocale } from 'react-datepicker';
import { fr } from 'date-fns/locale/fr';
import PhoneInput from 'react-phone-input-2';
import phoneFr from 'react-phone-input-2/lang/fr.json';
import { MdCalendarToday } from 'react-icons/md';
import 'react-datepicker/dist/react-datepicker.css';
import 'react-phone-input-2/lib/style.css';
import { formatPaymentMethod } from '../../lib/formatters';
import { parseYmd, toYmd } from '../../lib/dates';
import './forms.css';

registerLocale('fr', fr);

export const PAYMENT_METHODS = ['Cash', 'Credit Card', 'Debit Card', 'Mobile Money', 'Bank Transfer'];

/** children receives the attributes that tie the field to its label and error. */
export function Field({ label, error, help, children }) {
  const id = useId();
  const described = error ? `${id}-error` : help ? `${id}-help` : undefined;
  return (
    <div className="fw-field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': described })}
      {help && !error && <small id={`${id}-help`}>{help}</small>}
      {error && <span className="fw-error" id={`${id}-error`}>{error}</span>}
    </div>
  );
}

export function TextField({ label, error, help, value, onChange, multiline = false, ...rest }) {
  const Input = multiline ? 'textarea' : 'input';
  return (
    <Field label={label} error={error} help={help}>
      {(tie) => <Input {...tie} {...rest} className="fw-input" value={value ?? ''} onChange={(event) => onChange(event.target.value)} />}
    </Field>
  );
}

export function SelectField({ label, error, value, onChange, options, ...rest }) {
  return (
    <Field label={label} error={error}>
      {(tie) => (
        <select {...tie} {...rest} className="fw-input" value={value ?? ''} onChange={(event) => onChange(event.target.value)}>
          {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </select>
      )}
    </Field>
  );
}

export function MethodField({ value, onChange }) {
  // An older payment may carry another method: keep it in the list
  const methods = !value || PAYMENT_METHODS.includes(value) ? PAYMENT_METHODS : [value, ...PAYMENT_METHODS];
  return (
    <SelectField label="Mode de paiement" value={value} onChange={onChange}
      options={methods.map((method) => [method, formatPaymentMethod(method)])} />
  );
}

const grouped = (value) => (value === '' || value == null ? '' : Number(value).toLocaleString('fr-FR').replace(/\s/g, '\u00a0'));

/** An amount without decimals, written « 50 000 ». Gives back a number, or '' when empty. */
export function MoneyInput({ value, onChange, className = '', ...rest }) {
  const input = useRef(null);
  const after = useRef(null); // digits on the right of the cursor, to keep it in place
  useLayoutEffect(() => {
    if (after.current == null || !input.current) return;
    const text = input.current.value;
    let position = text.length;
    for (let left = after.current; left > 0 && position > 0; position -= 1) if (/\d/.test(text[position - 1])) left -= 1;
    input.current.setSelectionRange(position, position);
    after.current = null;
  });
  return (
    <input {...rest} ref={input} className={`fw-input ${className}`} type="text" inputMode="numeric" autoComplete="off"
      value={grouped(value)}
      onChange={({ target }) => {
        after.current = target.value.slice(target.selectionStart).replace(/\D/g, '').length;
        const digits = target.value.replace(/\D/g, '').slice(0, 10);
        onChange(digits === '' ? '' : Number(digits));
      }} />
  );
}

export function MoneyField({ label, error, help, ...rest }) {
  return <Field label={label} error={error} help={help}>{(tie) => <MoneyInput {...tie} {...rest} />}</Field>;
}

const YEAR_CHOICE = {
  showMonthDropdown: true, showYearDropdown: true, dropdownMode: 'select',
  minDate: new Date(1980, 0, 1), maxDate: new Date(new Date().getFullYear() + 1, 11, 31)
};

/** A day, kept as YYYY-MM-DD and shown as 25/12/2026. chooseYear: the month and the year can be picked directly. */
export function DateField({ label, error, help, value, onChange, min, disabled, alignRight = false, chooseYear = false }) {
  return (
    <Field label={label} error={error} help={help}>
      {(tie) => (
        <div className="fw-date">
          <DatePicker
            id={tie.id}
            ariaInvalid={tie['aria-invalid'] && 'true'}
            ariaDescribedBy={tie['aria-describedby']}
            locale="fr"
            dateFormat="dd/MM/yyyy"
            selected={value ? parseYmd(value) : null}
            onChange={(date) => date && onChange(toYmd(date))}
            minDate={min ? parseYmd(min) : undefined}
            disabled={disabled}
            {...(chooseYear && YEAR_CHOICE)}
            placeholderText="Choisir une date"
            popperProps={{ strategy: 'fixed' }}
            popperPlacement={alignRight ? 'bottom-end' : 'bottom-start'}
            showPopperArrow={false}
            previousMonthAriaLabel="Mois précédent"
            nextMonthAriaLabel="Mois suivant"
            customInput={<input className="fw-input" readOnly />}
          />
          <MdCalendarToday size={18} aria-hidden="true" />
        </div>
      )}
    </Field>
  );
}

export function PhoneField({ label, error, value, onChange }) {
  return (
    <Field label={label} error={error}>
      {(tie) => (
        <PhoneInput
          country="td"
          enableSearch
          localization={phoneFr}
          searchPlaceholder="Rechercher un pays"
          searchNotFound="Aucun pays trouvé"
          value={(value || '').replace(/^\+/, '')}
          onChange={(number) => onChange(number ? `+${number}` : '')}
          containerClass="fw-phone"
          inputClass="fw-input"
          inputProps={{ ...tie, autoComplete: 'tel' }}
        />
      )}
    </Field>
  );
}

/** One choice among a few, each on its own line. options: [value, label, detail] */
export function Options({ label, value, onChange, options, error }) {
  const id = useId();
  return (
    <div className="fw-options" role="radiogroup" aria-label={label} aria-describedby={error ? `${id}-error` : undefined}>
      {options.map(([option, text, detail]) => (
        <label key={option} className={option === value ? 'fw-chosen' : ''}>
          <input type="radio" name={id} checked={option === value} onChange={() => onChange(option)}
            data-invalid={error ? true : undefined} />
          <b>{text}</b>
          {detail && <span>{detail}</span>}
        </label>
      ))}
      {error && <span className="fw-error" id={`${id}-error`}>{error}</span>}
    </div>
  );
}

/** Hours and minutes. value: { hours, minutes } as typed. */
export function TimeField({ value, onChange, help, error }) {
  const minutes = useRef(null);
  const id = useId();
  const part = (name, max) => ({ target }) => {
    if (!/^\d{0,2}$/.test(target.value) || Number(target.value) > max) return;
    onChange({ ...value, [name]: target.value });
    if (name === 'hours' && target.value.length === 2) minutes.current?.focus();
  };
  const tie = { type: 'text', inputMode: 'numeric', autoComplete: 'off', className: 'fw-input', maxLength: 2,
    'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : undefined };
  return (
    <>
      <div className="fw-time">
        <input {...tie} aria-label="Heures" placeholder="HH" value={value.hours} onChange={part('hours', 23)} />
        <b aria-hidden="true">:</b>
        <input {...tie} ref={minutes} aria-label="Minutes" placeholder="MM" value={value.minutes} onChange={part('minutes', 59)} />
        <span className="fw-muted">{help}</span>
      </div>
      {error && <span className="fw-error" id={`${id}-error`}>{error}</span>}
    </>
  );
}

export const timeText = ({ hours, minutes }) => `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}`;

const PAYMENT_CHOICES = [['full', 'Tout payer'], ['partial', 'Une partie'], ['none', 'Plus tard']];

/** What the guest pays now. value: { type, amount, method } */
export function PaymentField({ value, onChange, balance, error }) {
  const { type, amount, method } = value;
  return (
    <>
      <div className="fw-segments" role="group" aria-label="Paiement">
        {PAYMENT_CHOICES.map(([id, text]) => (
          <button key={id} type="button" aria-pressed={type === id} onClick={() => onChange({ ...value, type: id, amount: '' })}>{text}</button>
        ))}
      </div>
      {type === 'none' ? <p className="fw-muted">Aucun paiement ne sera enregistré maintenant.</p> : (
        <div className="fw-stack">
          <MoneyField label="Montant (FCFA)" error={error} readOnly={type === 'full'}
            value={type === 'full' ? balance : amount} onChange={(next) => onChange({ ...value, amount: next })} />
          <MethodField value={method} onChange={(next) => onChange({ ...value, method: next })} />
        </div>
      )}
    </>
  );
}
