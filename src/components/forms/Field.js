// A field with its label, its help and its error. Kept apart from the calendar and the phone
// field, which are heavy, so that the sign-in page opens quickly.
import React, { useId } from 'react';
import './forms.css';

/** children receives the attributes that tie the field to its label and error. */
export function Field({ label, optional, error, help, children }) {
  const id = useId();
  const described = error ? `${id}-error` : help ? `${id}-help` : undefined;
  return (
    <div className="fw-field">
      <label htmlFor={id}>{label}{optional && <span className="fw-optional"> (facultatif)</span>}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': described })}
      {help && !error && <small id={`${id}-help`}>{help}</small>}
      {error && <span className="fw-error" id={`${id}-error`}>{error}</span>}
    </div>
  );
}

export function TextField({ label, optional, error, help, value, onChange, multiline = false, ...rest }) {
  const Input = multiline ? 'textarea' : 'input';
  return (
    <Field label={label} optional={optional} error={error} help={help}>
      {(tie) => <Input {...tie} {...rest} className="fw-input" value={value ?? ''} onChange={(event) => onChange(event.target.value)} />}
    </Field>
  );
}
