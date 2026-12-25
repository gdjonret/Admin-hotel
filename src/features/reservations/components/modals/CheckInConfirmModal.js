// Arrival of a guest: time, room, checks and payment.
import React, { useEffect, useMemo, useState } from 'react';
import http from '../../../../api/http';
import FormWindow, { Lines, Section, Total, showFirstError } from '../../../../components/forms/FormWindow';
import { Options, PaymentField, TimeField, timeText } from '../../../../components/forms/fields';
import { useRooms } from '../../../../context/RoomContext';
import { useTaxCalculation } from '../../../../hooks/useTaxCalculation';
import { DEFAULT_CHECKIN_TIME, nightsBetweenYmd, todayYmdTZ } from '../../../../lib/dates';
import { formatFCFA, formatRoomType } from '../../../../lib/formatters';
import eventBus, { EVENTS } from '../../../../utils/eventBus';
import { countNights, nightsPrice, nightsText, reasonOf, stayText, taxLines } from '../../bookings';
import PaymentQuestion, { settle } from './PaymentQuestion';

const CHECKS = ['Identité du client vérifiée', 'Mode de paiement vérifié', "Règles de l'hôtel expliquées"];

const typeName = (name) => String(name || '').replace(/ room$/i, '').trim().toLowerCase();
const byNumber = (a, b) => (parseInt(a.number, 10) || 0) - (parseInt(b.number, 10) || 0);

export default function CheckInConfirmModal({ reservation, onConfirm, onClose }) {
  const { rooms } = useRooms();
  const { calculateTaxes } = useTaxCalculation();
  const { id, guestName, reference, checkInDate, checkOutDate } = reservation;
  const today = useMemo(() => todayYmdTZ('Africa/Ndjamena'), []);

  const [time, setTime] = useState({ hours: '', minutes: '' });
  const [room, setRoom] = useState(String(reservation.roomNumber || '')); // the room the server knows
  const [upgraded, setUpgraded] = useState(false);
  const [choosing, setChoosing] = useState(''); // '', 'same' or 'better'
  const [choice, setChoice] = useState('');
  const [freeIds, setFreeIds] = useState(null);
  const [refusals, setRefusals] = useState(0); // the list is read again after a refused room
  const [upgradePrice, setUpgradePrice] = useState('KEEP_AGREED');
  const [checked, setChecked] = useState(CHECKS);
  const [payment, setPayment] = useState({ type: 'none', amount: '', method: 'Cash' });
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [asking, setAsking] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    http.get('/api/admin/rooms/available', { params: { checkInDate, checkOutDate, excludeBookingId: id } })
      .then(({ data }) => { if (active) setFreeIds(new Set((data || []).map((item) => String(item.id)))); })
      .catch((error) => {
        if (!active) return;
        setFreeIds(new Set());
        setProblem(reasonOf(error, "Les chambres libres n'ont pas pu être chargées. Fermez cette fenêtre, puis réessayez."));
      });
    return () => { active = false; };
  }, [id, checkInDate, checkOutDate, refusals]);

  // A better room costs more than the price agreed at the booking
  const agreedRate = Number(reservation.pricePerNight || 25000);
  const isSameType = (item) => (reservation.roomTypeId != null && item.roomTypeId != null
    ? Number(item.roomTypeId) === Number(reservation.roomTypeId)
    : !reservation.roomType || typeName(item.type) === typeName(reservation.roomType));
  const free = rooms.filter((item) => freeIds?.has(String(item.id))).sort(byNumber);
  const choices = {
    same: free.filter(isSameType),
    better: free.filter((item) => !isSameType(item) && Number(item.price || 0) > Number(reservation.pricePerNight || 0))
  };
  const assigned = rooms.find((item) => String(item.number) === room);
  const isUpgrade = upgraded || Boolean(assigned && reservation.roomType && !isSameType(assigned));

  // Nights are counted from today, when the guest really arrives
  const reservedNights = nightsBetweenYmd(checkInDate, checkOutDate) || 1;
  const nights = nightsBetweenYmd(today, checkOutDate) || reservedNights;
  const rate = isUpgrade && upgradePrice === 'ACTUAL_ROOM' ? Number(assigned?.price || agreedRate) : agreedRate;
  const price = calculateTaxes(rate, nights, 0);
  const keepsAgreedTotal = isUpgrade && upgradePrice === 'KEEP_AGREED' && nights === reservedNights;
  const total = keepsAgreedTotal ? Number(reservation.totalPrice || price.grandTotal) : price.grandTotal;
  const paid = Number(reservation.amountPaid || 0);
  const bill = settle(payment, { total, paid });

  const openChoice = (kind) => {
    setChoosing(choosing === kind ? '' : kind);
    setChoice('');
    setErrors({});
  };

  const attribute = async () => {
    const picked = choices[choosing].find((item) => String(item.number) === choice);
    if (!picked) return;
    setProblem('');
    setAssigning(true);
    try {
      if (choice !== room) {
        await http.post(`/api/admin/bookings/${id}/${choosing === 'better' ? 'upgrade-room' : 'assign-room'}`, { roomId: picked.id });
        eventBus.emit(EVENTS.ROOM_ASSIGNED);
      }
      setRoom(choice);
      setUpgraded(choosing === 'better');
      setChoosing('');
      setErrors(({ room: fixed, ...others }) => others);
    } catch (error) {
      setProblem(reasonOf(error, "La chambre n'a pas pu être attribuée. Veuillez réessayer."));
      setChoice('');
      setRefusals((count) => count + 1);
    } finally {
      setAssigning(false);
    }
  };

  const review = () => {
    const found = {};
    if (!time.hours || !time.minutes) found.time = "Entrez l'heure d'arrivée";
    if (choosing && choice && choice !== room) found.room = `Attribuez d'abord la chambre ${choice}, ou fermez la liste.`;
    else if (!room) found.room = 'Choisissez une chambre';
    if (bill.problem) found.payment = bill.problem;
    setErrors(found);
    setProblem('');
    if (found.room && !choosing) setChoosing('same');
    if (Object.keys(found).length > 0) {
      showFirstError();
      return;
    }
    if (today > checkOutDate) {
      setProblem('La date de départ est déjà passée. Modifiez les dates de la réservation.');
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
        checkInDate,
        checkInTime: timeText(time),
        roomNumber: room,
        roomAlreadyAssigned: true,
        actualCheckInDate: today,
        actualNights: nights,
        updatedTotalPrice: total,
        upgradePriceChoice: isUpgrade ? upgradePrice : undefined,
        paymentMethod: payment.method,
        paymentStatus: bill.paymentStatus,
        amountPaid: bill.amountPaid
      });
      eventBus.emit(EVENTS.GUEST_UPDATED);
      eventBus.emit(EVENTS.GUEST_CHECKED_IN, { reservationId: id });
      onClose();
    } catch (error) {
      setProblem(reasonOf(error, "L'arrivée n'a pas pu être enregistrée. Veuillez réessayer."));
      setSaving(false);
    }
  };

  const summary = (
    <>
      <Section title="À payer">
        <Lines rows={[
          keepsAgreedTotal ? ['Prix convenu', formatFCFA(total)] : [nightsPrice(nights, rate), formatFCFA(rate * nights)],
          ...(keepsAgreedTotal ? [] : taxLines(price)),
          ['Déjà payé', formatFCFA(paid)]
        ]} />
        <Total label="Reste" value={formatFCFA(bill.balance)} />
        {nights !== reservedNights && !keepsAgreedTotal && (
          <p className="fw-note">
            {nights > reservedNights ? 'Arrivée en avance' : 'Arrivée en retard'} : {countNights(nights)} au lieu de {reservedNights}.
          </p>
        )}
      </Section>
      <Section title="Paiement">
        {bill.balance > 0
          ? <PaymentField value={payment} balance={bill.balance} error={errors.payment}
              onChange={(next) => { setPayment(next); setErrors(({ payment: fixed, ...others }) => others); }} />
          : <p className="fw-muted">Tout est déjà payé.</p>}
      </Section>
    </>
  );

  const roomList = () => {
    if (!freeIds) return <p className="fw-muted" role="status">Recherche des chambres libres…</p>;
    const list = choices[choosing];
    if (list.length === 0) {
      return (
        <p className="fw-muted">
          {choosing === 'better' ? "Aucune chambre d'un type supérieur n'est libre" : "Aucune chambre de ce type n'est libre"} pour ces dates.
        </p>
      );
    }
    return (
      <div className="fw-stack">
        <Options label="Chambres libres" value={choice} onChange={setChoice}
          options={list.map((item) => [
            String(item.number), String(item.number),
            choosing === 'better' ? `${formatRoomType(item.type).trim()}, ${formatFCFA(item.price)} / nuit` : formatRoomType(item.type).trim()
          ])} />
        {choice && (
          <button type="button" className="fw-button" onClick={attribute} disabled={assigning}>
            {assigning ? 'Attribution en cours…' : `Attribuer la chambre ${choice}`}
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <FormWindow
        size="large"
        title="Enregistrer l'arrivée"
        subtitle={[guestName, stayText([checkInDate, checkOutDate], today), nightsText([checkInDate, checkOutDate])].filter(Boolean).join(', ')}
        aside={summary}
        error={problem}
        busy={saving || assigning}
        onClose={onClose}
        onSubmit={review}
        footer={(
          <>
            <button type="button" className="fw-button" onClick={onClose} disabled={saving || assigning}>Annuler</button>
            <button type="submit" className="fw-button fw-primary" disabled={saving || assigning}>
              {saving ? 'Enregistrement…' : "Enregistrer l'arrivée"}
            </button>
          </>
        )}
      >
        <Section title="Heure d'arrivée">
          <TimeField value={time} error={errors.time} help={`Habituellement à partir de ${DEFAULT_CHECKIN_TIME}`}
            onChange={(next) => { setTime(next); setErrors(({ time: fixed, ...others }) => others); }} />
        </Section>

        <Section title="Chambre">
          <div className="fw-stack">
            <div className="fw-line">
              <div>
                {room ? <b>{room}</b> : <b>À choisir</b>}
                {`, ${formatRoomType(room && assigned ? assigned.type : reservation.roomType).trim()}`}
              </div>
              <div className="fw-links">
                <button type="button" className="fw-link" aria-expanded={choosing === 'same'} onClick={() => openChoice('same')}>
                  {choosing === 'same' ? 'Fermer la liste' : room ? 'Changer' : 'Choisir'}
                </button>
                <button type="button" className="fw-link" aria-expanded={choosing === 'better'} onClick={() => openChoice('better')}>
                  {choosing === 'better' ? 'Fermer la liste' : 'Surclasser'}
                </button>
              </div>
            </div>
            {errors.room && <span className="fw-error" role="alert">{errors.room}</span>}
            {choosing && roomList()}
            {isUpgrade && !choosing && (
              <Options label="Prix de la chambre" value={upgradePrice} onChange={setUpgradePrice} options={[
                ['KEEP_AGREED', 'Garder le prix convenu', `${formatFCFA(agreedRate)} / nuit`],
                ['ACTUAL_ROOM', 'Prix de la nouvelle chambre', `${formatFCFA(assigned?.price || agreedRate)} / nuit`]
              ]} />
            )}
          </div>
        </Section>

        <Section title="À vérifier">
          {CHECKS.map((text) => (
            <label key={text} className="fw-check">
              <input type="checkbox" checked={checked.includes(text)}
                onChange={() => setChecked(checked.includes(text) ? checked.filter((item) => item !== text) : [...checked, text])} />
              {text}
            </label>
          ))}
        </Section>
      </FormWindow>
      {asking && (
        <PaymentQuestion guestName={guestName} method={payment.method} now={bill.now} left={bill.left}
          onConfirm={save} onCancel={() => setAsking(false)} />
      )}
    </>
  );
}
