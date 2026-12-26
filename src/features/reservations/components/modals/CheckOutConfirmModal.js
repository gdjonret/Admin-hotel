// Departure of a guest: time, nights billed, extra charges and payment.
import React, { useMemo, useState } from 'react';
import { MdAdd, MdDeleteOutline } from 'react-icons/md';
import FormWindow, { Lines, Section, Total, showFirstError } from '../../../../components/forms/FormWindow';
import { MoneyField, MoneyInput, Options, PaymentField, Reminders, TextField, TimeField, timeText } from '../../../../components/forms/fields';
import { useRole } from '../../../../hooks/useRole';
import { useTaxCalculation } from '../../../../hooks/useTaxCalculation';
import { DEFAULT_CHECKOUT_TIME, nightsBetweenYmd, todayYmdTZ } from '../../../../lib/dates';
import { formatFCFA } from '../../../../lib/formatters';
import eventBus, { EVENTS } from '../../../../utils/eventBus';
import { chargeName, chargesOf, countNights, lateText, nightsPrice, reasonOf, stayText, taxLines } from '../../bookings';
import PaymentQuestion, { settle } from './PaymentQuestion';

const TASKS = ['Inspecter la chambre', 'Récupérer les clés', 'Vérifier les frais'];

export default function CheckOutConfirmModal({ reservation, onConfirm, onClose }) {
  const { calculateTaxes } = useTaxCalculation();
  const { isAdmin } = useRole();
  const { id, guestName, roomNumber, reference, checkInDate, actualCheckInDate, checkOutDate } = reservation;
  const today = useMemo(() => todayYmdTZ('Africa/Ndjamena'), []);

  const [time, setTime] = useState({ hours: '', minutes: '' });
  const [billing, setBilling] = useState('reserved');
  // Start with the charges added during the stay, so none is lost at departure
  const [charges, setCharges] = useState(() => chargesOf(reservation).map((charge) => ({
    ...charge, label: chargeName(charge), amount: Number(charge.amount || charge.price) || 0
  })));
  const [discount, setDiscount] = useState('');
  const [lateFee, setLateFee] = useState('');
  const [notes, setNotes] = useState(null); // null while the field is closed
  const [payment, setPayment] = useState({ type: 'none', amount: '', method: 'Cash' });
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);

  const rate = Number(reservation.pricePerNight || 25000);
  // A guest who came earlier or later than booked was billed from that day at arrival
  const arrival = actualCheckInDate || checkInDate;
  const reservedNights = nightsBetweenYmd(arrival, checkOutDate) || 1;
  const actualNights = nightsBetweenYmd(arrival, today) || 1;
  const early = today < checkOutDate;
  const late = today > checkOutDate;
  const nights = late || (early && billing === 'actual') ? actualNights : reservedNights;

  const extras = charges.reduce((sum, charge) => sum + (Number(charge.amount) || 0), 0) + Number(lateFee || 0);
  const price = calculateTaxes(rate, nights, extras - Number(discount || 0));
  const total = Math.max(0, price.grandTotal);
  const paid = Number(reservation.amountPaid || 0);
  const bill = settle(payment, { total, paid });

  const fixed = (name) => setErrors(({ [name]: gone, ...others }) => others);
  const changeCharge = (index, change) => {
    setCharges(charges.map((charge, position) => (position === index ? { ...charge, ...change } : charge)));
    fixed('charges');
  };

  const review = () => {
    const found = {};
    if (!time.hours || !time.minutes) found.time = "Entrez l’heure de départ";
    if (charges.some((charge) => Number(charge.amount) > 0 && !charge.label.trim())) found.charges = 'Écrivez à quoi correspond ce montant';
    if (Number(discount) > rate * nights + extras) found.discount = 'La réduction dépasse le total';
    if (bill.problem) found.payment = bill.problem;
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length > 0) {
      showFirstError();
      return;
    }
    if (paid > total) {
      setProblem(`Le client a déjà payé ${formatFCFA(paid)}, plus que ce total. Un administrateur doit d’abord corriger le paiement.`);
      return;
    }
    if (bill.balance > 0) setAsking(true);
    else save();
  };

  const save = async () => {
    setAsking(false);
    setSaving(true);
    try {
      await onConfirm({
        id,
        reference,
        checkOutDate,
        checkOutTime: timeText(time),
        actualCheckOutDate: today,
        actualNights: nights,
        billingMethod: early ? billing : 'reserved',
        finalTotalPrice: total,
        paymentMethod: payment.method,
        paymentStatus: bill.paymentStatus,
        amountPaid: bill.amountPaid,
        chargesJson: JSON.stringify(charges.filter((charge) => Number(charge.amount) > 0).map(({ added, ...charge }) => charge)),
        internalNotes: notes || ''
      });
      eventBus.emit(EVENTS.GUEST_UPDATED);
      onClose();
    } catch (error) {
      setProblem(reasonOf(error, "Le départ n’a pas pu être enregistré. Veuillez réessayer."));
      setSaving(false);
    }
  };

  const summary = (
    <>
      <Section title="À payer">
        <Lines rows={[
          [nightsPrice(nights, rate), formatFCFA(rate * nights)],
          ...charges.filter((charge) => Number(charge.amount) > 0).map((charge) => [charge.label || 'Frais', formatFCFA(charge.amount)]),
          Number(lateFee) > 0 && ['Départ tardif', formatFCFA(lateFee)],
          Number(discount) > 0 && ['Réduction', `− ${formatFCFA(discount)}`],
          ...taxLines(price),
          ['Déjà payé', formatFCFA(paid)]
        ]} />
        <Total label="Reste" value={formatFCFA(bill.balance)} />
      </Section>
      <Section title="Paiement">
        {bill.balance > 0
          ? <PaymentField value={payment} balance={bill.balance} error={errors.payment}
              onChange={(next) => { setPayment(next); fixed('payment'); }} />
          : <p className="fw-muted">Tout est déjà payé.</p>}
      </Section>
    </>
  );

  return (
    <>
      <FormWindow
        size="large"
        title="Enregistrer le départ"
        subtitle={[guestName, roomNumber && `chambre ${roomNumber}`, stayText([arrival, checkOutDate], today)].filter(Boolean).join(', ')}
        aside={summary}
        error={problem}
        busy={saving}
        onClose={onClose}
        onSubmit={review}
        footer={(
          <>
            <button type="button" className="fw-button" onClick={onClose} disabled={saving}>Annuler</button>
            <button type="submit" className="fw-button fw-primary" disabled={saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer le départ'}
            </button>
          </>
        )}
      >
        <Section title="Heure de départ">
          <TimeField value={time} error={errors.time} help={`Habituellement avant ${DEFAULT_CHECKOUT_TIME}`}
            onChange={(next) => { setTime(next); fixed('time'); }} />
        </Section>

        {early && (
          <Section title={`Départ ${countNights(nightsBetweenYmd(today, checkOutDate))} plus tôt`}>
            <Options label="Nuits à facturer" value={billing} onChange={setBilling} options={[
              ['reserved', `Facturer toute la réservation, ${countNights(reservedNights)}`, formatFCFA(rate * reservedNights)],
              ['actual', `Facturer le séjour réel, ${countNights(actualNights)}`, formatFCFA(rate * actualNights)]
            ]} />
          </Section>
        )}
        {late && (
          <Section>
            <p className="fw-note">{lateText(checkOutDate, today)}</p>
          </Section>
        )}

        <Section title="À faire avant le départ"><Reminders tasks={TASKS} /></Section>

        <Section title="Frais supplémentaires" action={(
          <button type="button" className="fw-link" onClick={() => setCharges([...charges, { label: '', amount: '', added: true }])}>
            <MdAdd size={20} aria-hidden="true" /> Ajouter
          </button>
        )}>
          {charges.length === 0 && <p className="fw-muted">Aucun supplément.</p>}
          <ul className="fw-items">
            {charges.map((charge, index) => (
              <li key={index}>
                {charge.added ? (
                  <>
                    <input className="fw-input" aria-label="Description des frais" placeholder="Description" autoFocus
                      value={charge.label} onChange={(event) => changeCharge(index, { label: event.target.value })}
                      aria-invalid={errors.charges && Number(charge.amount) > 0 && !charge.label.trim() ? true : undefined} />
                    <MoneyInput className="fw-amount" aria-label="Montant des frais (FCFA)" placeholder="Montant"
                      value={charge.amount} onChange={(amount) => changeCharge(index, { amount })} />
                  </>
                ) : <><span>{charge.label}</span><span>{formatFCFA(charge.amount)}</span></>}
                <button type="button" className="fw-icon" aria-label={`Supprimer ${charge.label || 'ces frais'}`}
                  onClick={() => setCharges(charges.filter((_, position) => position !== index))}>
                  <MdDeleteOutline size={20} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {errors.charges && <span className="fw-error" role="alert">{errors.charges}</span>}
        </Section>

        <Section>
          <div className="fw-stack">
            <div className="fw-grid">
              {isAdmin && (
                <MoneyField label="Réduction (FCFA)" optional placeholder="0" value={discount} error={errors.discount}
                  onChange={(value) => { setDiscount(value); fixed('discount'); }} />
              )}
              <MoneyField label="Départ tardif (FCFA)" optional placeholder="0" value={lateFee} onChange={setLateFee} />
            </div>
            {notes === null ? (
              <div>
                <button type="button" className="fw-link" onClick={() => setNotes('')}>
                  <MdAdd size={20} aria-hidden="true" /> Ajouter une note interne
                </button>
              </div>
            ) : (
              <TextField label="Note interne" maxLength={2000} help="Pour l’équipe seulement. Elle se lit dans les détails de la réservation, pas sur le reçu." multiline autoFocus value={notes} onChange={setNotes} />
            )}
          </div>
        </Section>
      </FormWindow>
      {asking && (
        <PaymentQuestion guestName={guestName} method={payment.method} now={bill.now} left={bill.left}
          onConfirm={save} onCancel={() => setAsking(false)} />
      )}
    </>
  );
}
