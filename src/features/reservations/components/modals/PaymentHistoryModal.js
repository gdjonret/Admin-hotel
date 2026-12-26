// Payments of a booking: what is left, a new payment, and the ones already received.
import React, { useCallback, useEffect, useState } from 'react';
import { MdDeleteOutline, MdOutlineEdit } from 'react-icons/md';
import { deletePayment, fetchReservationById, getPayments, recordPayment, updatePayment } from '../../../../api/reservations';
import FormWindow, { QuestionWindow, Section, showFirstError } from '../../../../components/forms/FormWindow';
import { MethodField, MoneyField, TextField } from '../../../../components/forms/fields';
import { useRooms } from '../../../../context/RoomContext';
import { useTaxCalculation } from '../../../../hooks/useTaxCalculation';
import { todayYmdTZ } from '../../../../lib/dates';
import { formatFCFA, formatNumber, formatPaymentMethod } from '../../../../lib/formatters';
import { toast } from '../../../../utils/toast';
import { countNights, extraNightsOf, momentText, reasonOf, totalOf } from '../../bookings';

// Notes written by the server at arrival and departure
const NOTES = { 'Check-in payment': "à l’arrivée", 'Check-out payment': 'au départ' };
const EMPTY = { amount: '', paymentMethod: 'Cash', notes: '' };


export default function PaymentHistoryModal({ reservation, onClose, onRefresh }) {
  const { calculateTaxes } = useTaxCalculation();
  const { getRoomPrice } = useRooms();
  const { id } = reservation;
  const [booking, setBooking] = useState(null);
  const [payments, setPayments] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null); // the payment being corrected
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, current] = await Promise.all([getPayments(id), fetchReservationById(id)]);
      setPayments(list || []);
      setBooking(current);
      setProblem('');
      return true;
    } catch (failure) {
      setProblem("Les paiements n’ont pas pu être chargés. Fermez cette fenêtre, puis réessayez.");
      return false;
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const total = booking ? totalOf(booking, calculateTaxes, getRoomPrice) : 0;
  const paid = Number(booking?.amountPaid || 0);
  const left = total - paid;
  const most = left + Number(editing?.amount || 0); // a corrected payment frees its former amount
  const today = todayYmdTZ('Africa/Ndjamena');
  const extra = extraNightsOf(booking, today); // the server only takes them at the departure

  const closeForm = () => {
    setEditing(null);
    setForm(EMPTY);
    setError('');
  };

  const send = async (change, done, failed) => {
    setSaving(true);
    setProblem('');
    try {
      await change();
      toast.success(done);
      closeForm();
      await load();
      onRefresh?.();
    } catch (failure) {
      setProblem(reasonOf(failure, failed));
    } finally {
      setSaving(false);
    }
  };

  const save = () => {
    if (!booking || (!editing && left <= 0)) return;
    const wrong = !(form.amount > 0) ? 'Entrez un montant supérieur à zéro'
      : form.amount > most ? `Le montant dépasse le reste à payer (${formatFCFA(most)})` : '';
    setError(wrong);
    if (wrong) {
      showFirstError();
      return;
    }
    if (editing) {
      send(() => updatePayment(id, editing.id, form), 'Le paiement est modifié.', "Le paiement n’a pas pu être modifié. Veuillez réessayer.");
    } else {
      send(() => recordPayment(id, form), `Le paiement de ${formatFCFA(form.amount)} est enregistré.`,
        "Le paiement n’a pas pu être enregistré. Veuillez réessayer.");
    }
  };

  const remove = () => {
    const payment = deleting;
    setDeleting(null);
    send(() => deletePayment(id, payment.id), 'Le paiement est supprimé.', "Le paiement n’a pas pu être supprimé. Veuillez réessayer.");
  };

  const edit = (payment) => {
    setEditing(payment);
    setForm({ amount: Math.round(Number(payment.amount)), paymentMethod: payment.paymentMethod, notes: payment.notes || '' });
    setError('');
  };

  const describe = (payment) => [formatPaymentMethod(payment.paymentMethod), momentText(payment.createdAt, today),
    NOTES[payment.notes] || payment.notes].filter(Boolean).join(', ');

  return (
    <>
      <FormWindow
        title="Paiements"
        subtitle={[reservation.guestName, reservation.roomNumber && `chambre ${reservation.roomNumber}`].filter(Boolean).join(', ')}
        error={problem}
        busy={saving}
        onClose={onClose}
        onSubmit={save}
        footer={<button type="button" className="fw-button" onClick={onClose} disabled={saving}>Fermer</button>}
      >
        {!booking ? <Section>{!problem && <p className="fw-muted" role="status">Chargement des paiements…</p>}</Section> : (
          <>
            <Section>
              <div className="fw-three">
                <div><span className="fw-muted">Total</span><b>{formatNumber(total)} <small>FCFA</small></b></div>
                <div><span className="fw-muted">Payé</span><b>{formatNumber(paid)} <small>FCFA</small></b></div>
                <div><span className="fw-muted">Reste</span><b>{formatNumber(left)} <small>FCFA</small></b></div>
              </div>
              {extra > 0 && (
                <p className="fw-note">
                  Départ en retard : {countNights(extra)} de plus, {formatFCFA(totalOf(booking, calculateTaxes, getRoomPrice, today) - total)} à payer au départ.
                </p>
              )}
            </Section>
            {(editing || left > 0) && (
              <Section title={editing ? `Corriger le paiement de ${formatFCFA(editing.amount)}` : 'Nouveau paiement'}>
                <div className="fw-stack">
                  <div className="fw-grid">
                    <MoneyField label="Montant (FCFA)" value={form.amount} error={error}
                      onChange={(amount) => { setForm({ ...form, amount }); setError(''); }} />
                    <MethodField value={form.paymentMethod} onChange={(paymentMethod) => setForm({ ...form, paymentMethod })} />
                  </div>
                  {!NOTES[form.notes] && (
                    <TextField label="Note" optional value={form.notes} onChange={(notes) => setForm({ ...form, notes })} />
                  )}
                  <button type="submit" className="fw-button fw-primary" disabled={saving}>
                    {saving ? 'Enregistrement…' : editing ? 'Enregistrer la correction' : 'Enregistrer le paiement'}
                  </button>
                  {editing && <button type="button" className="fw-button" onClick={closeForm} disabled={saving}>Ne rien changer</button>}
                </div>
              </Section>
            )}
            <Section title="Paiements reçus">
              {payments.length === 0 && <p className="fw-muted">Aucun paiement reçu.</p>}
              <ul className="fw-items">
                {payments.map((payment) => (
                  <li key={payment.id}>
                    <div>{formatFCFA(payment.amount)}<div className="fw-muted">{describe(payment)}</div></div>
                    <button type="button" className="fw-icon" aria-label={`Corriger le paiement de ${formatFCFA(payment.amount)}`}
                      onClick={() => edit(payment)} disabled={saving}>
                      <MdOutlineEdit size={20} aria-hidden="true" />
                    </button>
                    <button type="button" className="fw-icon" aria-label={`Supprimer le paiement de ${formatFCFA(payment.amount)}`}
                      onClick={() => setDeleting(payment)} disabled={saving}>
                      <MdDeleteOutline size={20} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          </>
        )}
      </FormWindow>
      {deleting && (
        <QuestionWindow danger title="Supprimer ce paiement ?" subtitle={`${formatFCFA(deleting.amount)}, ${describe(deleting)}`}
          confirmText="Supprimer le paiement" cancelText="Garder" onConfirm={remove} onCancel={() => setDeleting(null)}>
          <p>Le reste à payer deviendra {formatFCFA(left + Number(deleting.amount))}.</p>
        </QuestionWindow>
      )}
    </>
  );
}
