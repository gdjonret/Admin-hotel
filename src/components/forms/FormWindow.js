// The one window every form opens in: title, content that scrolls, buttons always in view.
import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdClose } from 'react-icons/md';
import './forms.css';

const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled])';

// Only the window on top answers to the keyboard
const opened = [];

// What a click changes without typing
const CHOICES = '.react-datepicker__day, .fw-segments button';

/** Takes the user to the first field to correct. */
export const showFirstError = () => setTimeout(() => {
  const windows = document.querySelectorAll('.fw');
  windows[windows.length - 1]?.querySelector('[aria-invalid="true"], [data-invalid="true"]')?.focus();
}, 0);

/**
 * size: "large" (with `aside` on the right), "medium", "small" or "question".
 * With onSubmit, the window is a form and its main button must be of type submit.
 */
export default function FormWindow({
  title, subtitle, size = 'small', aside, children, footer, error,
  onClose, onSubmit, busy = false, closeOutside = false, className = ''
}) {
  const titleId = useId();
  const box = useRef(null);
  const latest = useRef({});
  const changed = useRef(false);
  const [leaving, setLeaving] = useState(false);
  // Escape and the cross ask first when something would be lost
  const leave = () => (changed.current ? setLeaving(true) : onClose?.());
  latest.current = { leave, busy };

  useEffect(() => {
    const before = document.activeElement;
    const me = {};
    opened.push(me);
    document.body.classList.add('fw-open');
    box.current?.focus();

    const onKey = (event) => {
      if (opened[opened.length - 1] !== me || event.defaultPrevented) return;
      if (event.key === 'Escape' && !latest.current.busy) latest.current.leave();
      if (event.key !== 'Tab' || !box.current) return;
      const fields = [...box.current.querySelectorAll(FOCUSABLE)];
      const [first, last] = [fields[0], fields[fields.length - 1]];
      const { activeElement } = document;
      if (!box.current.contains(activeElement)) {
        event.preventDefault();
        first?.focus();
      } else if (event.shiftKey && (activeElement === first || activeElement === box.current)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      opened.splice(opened.indexOf(me), 1);
      if (opened.length === 0) document.body.classList.remove('fw-open');
      before?.focus?.();
    };
  }, []);

  const Content = onSubmit ? 'form' : 'div';
  const submit = onSubmit && ((event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!busy) onSubmit(event);
  });

  return createPortal(
    <div className={`fw-veil ${className}`} onMouseDown={(event) => {
      if (closeOutside && !busy && event.target === event.currentTarget) leave();
    }}>
      <div
        ref={box}
        className={`fw fw-${size}`}
        role={size === 'question' ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onInput={() => { changed.current = true; }}
        onClick={(event) => { if (event.target.closest(CHOICES)) changed.current = true; }}
      >
        <Content className="fw-content" {...(onSubmit && { onSubmit: submit, noValidate: true })}>
        <div className="fw-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="fw-close" aria-label="Fermer" onClick={leave} disabled={busy}>
            <MdClose size={22} aria-hidden="true" />
          </button>
        </div>
        <div className={`fw-body${aside ? ' fw-two' : ''}`}>
          <div className="fw-main">{children}</div>
          {aside && <div className="fw-aside">{aside}</div>}
        </div>
        {error && <p className="fw-alert" role="alert">{error}</p>}
        {footer && <div className="fw-foot">{footer}</div>}
        </Content>
      </div>
      {leaving && (
        <QuestionWindow danger title="Quitter sans enregistrer ?" confirmText="Quitter" cancelText="Continuer"
          onConfirm={() => { setLeaving(false); onClose?.(); }} onCancel={() => setLeaving(false)}>
          <p>Ce que vous avez rempli sera perdu.</p>
        </QuestionWindow>
      )}
    </div>,
    document.body
  );
}

export function Section({ title, action, children }) {
  return (
    <section className="fw-section">
      {title && (action ? <div className="fw-line"><h3>{title}</h3>{action}</div> : <h3>{title}</h3>)}
      {children}
    </section>
  );
}

/** Lines of an invoice or a summary; empty lines are skipped. */
export function Lines({ rows }) {
  return (
    <dl className="fw-lines">
      {rows.filter(Boolean).map(([label, value], index) => (
        <React.Fragment key={`${label}-${index}`}><dt>{label}</dt><dd>{value}</dd></React.Fragment>
      ))}
    </dl>
  );
}

export function Total({ label, value }) {
  return <p className="fw-total"><span>{label}</span><span>{value}</span></p>;
}

/** Asks before something that cannot be undone, or before money is recorded. */
export function QuestionWindow({
  title, subtitle, children, confirmText = 'Confirmer', cancelText = 'Annuler', danger = false, onConfirm, onCancel
}) {
  return (
    <FormWindow
      size="question"
      title={title}
      subtitle={subtitle}
      onClose={onCancel}
      footer={(
        <>
          <button type="button" className="fw-button" onClick={onCancel}>{cancelText}</button>
          <button type="button" className={`fw-button ${danger ? 'fw-danger' : 'fw-primary'}`} onClick={onConfirm}>{confirmText}</button>
        </>
      )}
    >
      <Section>{children}</Section>
    </FormWindow>
  );
}
