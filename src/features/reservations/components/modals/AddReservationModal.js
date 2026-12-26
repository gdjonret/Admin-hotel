// New booking, on one page.
import React, { useState } from 'react';
import { MdAdd } from 'react-icons/md';
import { createBookingFromPublicForm } from '../../../../api/bookings';
import FormWindow, { Lines, Section, Total, showFirstError } from '../../../../components/forms/FormWindow';
import { DateField, Options, PhoneField, TextField } from '../../../../components/forms/fields';
import { useRooms } from '../../../../context/RoomContext';
import { useTaxCalculation } from '../../../../hooks/useTaxCalculation';
import { addDaysYmd, nightsBetweenYmd, todayYmdTZ } from '../../../../lib/dates';
import { formatFCFA, formatRoomType } from '../../../../lib/formatters';
import { nightsPrice, stayText, taxLines } from '../../bookings';

const EMPTY = {
  firstName: '', lastName: '', phone: '', email: '', country: '', city: '', zipCode: '',
  arrivalDate: '', departureDate: '', adults: '1', kids: '0', roomType: '', specialRequest: '', paymentMethod: 'CASH',
  company: '' // hidden field: only robots fill it
};

const isPhoneValid = (phone) => {
  const digits = phone.replace(/\D/g, '');
  return phone.startsWith('+') && digits.length >= 10 && digits.length <= 15;
};

const check = (form) => {
  const errors = {};
  if (!form.firstName.trim()) errors.firstName = 'Entrez le prénom';
  if (!form.lastName.trim()) errors.lastName = 'Entrez le nom';
  if (!isPhoneValid(form.phone)) errors.phone = 'Entrez un numéro complet, avec le code du pays';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errors.email = 'Entrez une adresse e-mail complète';
  if (!form.arrivalDate) errors.arrivalDate = "Choisissez la date d’arrivée";
  if (!form.departureDate) errors.departureDate = 'Choisissez la date de départ';
  else if (form.arrivalDate && form.departureDate <= form.arrivalDate) errors.departureDate = "Le départ doit être après l’arrivée";
  if (!form.roomType) errors.roomType = 'Choisissez un type de chambre';
  if (!(Number(form.adults) >= 1)) errors.adults = 'Entrez au moins 1 adulte';
  if (Number(form.kids) < 0) errors.kids = 'Entrez 0 ou plus';
  if (form.company.trim()) errors.company = 'Bot détecté';
  return errors;
};

/**
 * room: the room chosen on the Chambres page. It is kept while its type stays the one chosen here.
 * guest: the client chosen on the Clients page.
 */
export default function AddReservationModal({ room, guest, onClose, onSubmitSuccess }) {
  const { getRoomTypes, getRoomPrice } = useRooms();
  const { calculateTaxes } = useTaxCalculation();
  const [form, setForm] = useState(() => ({
    ...EMPTY, ...Object.fromEntries(Object.entries(guest || {}).map(([name, value]) => [name, value || ''])), roomType: room?.type || ''
  }));
  const keepsRoom = Boolean(room) && form.roomType === room.type;
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const [more, setMore] = useState({ address: Boolean(guest?.city || guest?.country), request: false });

  const today = todayYmdTZ('Africa/Ndjamena');
  const nights = nightsBetweenYmd(form.arrivalDate, form.departureDate);
  const rate = form.roomType ? Number(getRoomPrice(form.roomType)) || 0 : 0;
  const price = rate && nights ? calculateTaxes(rate, nights, 0) : null;

  const set = (name) => (value) => {
    setForm((before) => ({ ...before, [name]: value }));
    setErrors(({ [name]: fixed, ...others }) => others);
  };
  const field = (name) => ({ value: form[name], onChange: set(name), error: errors[name] });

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
      const { company, ...booking } = form;
      const saved = await createBookingFromPublicForm({
        ...booking, email: form.email.trim(), postalCode: form.zipCode, totalPrice: price?.grandTotal || 0
      });
      await onSubmitSuccess?.(saved, keepsRoom);
    } catch (error) {
      setProblem(error?.message || "La réservation n’a pas pu être créée. Veuillez réessayer.");
      setSaving(false);
    }
  };

  const summary = (
    <>
      <Section title="Résumé">
        <Lines rows={[
          ['Séjour', nights ? stayText([form.arrivalDate, form.departureDate], today) : '—'],
          ['Chambre', form.roomType ? formatRoomType(form.roomType) : '—'],
          price && [nightsPrice(nights, rate), formatFCFA(rate * nights)],
          ...taxLines(price)
        ]} />
        <Total label="Total" value={price ? formatFCFA(price.grandTotal) : '—'} />
      </Section>
      <Section title="Mode de paiement">
        <Options label="Mode de paiement" {...field('paymentMethod')}
          options={[['CASH', "Espèces, à l’hôtel"], ['CARD', 'Carte de crédit ou débit']]} />
      </Section>
    </>
  );

  return (
    <FormWindow
      size="large"
      title="Nouvelle réservation"
      subtitle={keepsRoom ? `Chambre ${room.number}` : undefined}
      aside={summary}
      error={problem}
      busy={saving}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <button type="button" className="fw-button" onClick={onClose} disabled={saving}>Annuler</button>
          <button type="submit" className="fw-button fw-primary" disabled={saving}>
            {saving ? 'Création en cours…' : 'Créer la réservation'}
          </button>
        </>
      )}
    >
      <Section title="Client">
        <div className="fw-grid fw-contact">
          <TextField label="Prénom" autoComplete="off" {...field('firstName')} />
          <TextField label="Nom" autoComplete="off" {...field('lastName')} />
          <PhoneField label="Téléphone" {...field('phone')} />
          <TextField label="E-mail" type="email" autoComplete="off" {...field('email')} />
        </div>
      </Section>

      <Section title="Séjour">
        <div className="fw-stack">
          <div className="fw-grid">
            <DateField label="Arrivée" help="À partir de 12:00" min={today} {...field('arrivalDate')} />
            <DateField label="Départ" alignRight help="Avant 12:00" min={addDaysYmd(form.arrivalDate || today, 1)} {...field('departureDate')} />
          </div>
          <Options label="Type de chambre" {...field('roomType')}
            options={getRoomTypes().map(({ type, price: perNight }) => [
              type, formatRoomType(type), `${formatFCFA(perNight)} la nuit`
            ])} />
          <div className="fw-grid">
            <TextField label="Adultes" type="number" min={1} inputMode="numeric" {...field('adults')} />
            <TextField label="Enfants" type="number" min={0} inputMode="numeric" {...field('kids')} />
          </div>
        </div>
      </Section>

      {(more.address || more.request) && (
        <Section title={more.address ? 'Adresse' : undefined}>
          <div className="fw-stack">
            {more.address && (
              <div className="fw-grid">
                <TextField label="Pays" optional autoFocus={!guest} {...field('country')} />
                <TextField label="Ville" optional {...field('city')} />
                <TextField label="Code postal" optional {...field('zipCode')} />
              </div>
            )}
            {more.request && (
              <TextField label="Demande spéciale" optional multiline autoFocus maxLength={800}
                placeholder="Exemple : arrivée tard le soir" help={`${form.specialRequest.length} / 800 caractères`}
                {...field('specialRequest')} />
            )}
          </div>
        </Section>
      )}
      {!(more.address && more.request) && (
        <Section>
          <div className="fw-links">
            {!more.address && (
              <button type="button" className="fw-link" onClick={() => setMore({ ...more, address: true })}>
                <MdAdd size={20} aria-hidden="true" /> Ajouter une adresse
              </button>
            )}
            {!more.request && (
              <button type="button" className="fw-link" onClick={() => setMore({ ...more, request: true })}>
                <MdAdd size={20} aria-hidden="true" /> Ajouter une demande spéciale
              </button>
            )}
          </div>
        </Section>
      )}
      <div className="fw-trap" aria-hidden="true">
        <input name="company" tabIndex={-1} autoComplete="off" value={form.company}
          onChange={(event) => set('company')(event.target.value)} />
      </div>
    </FormWindow>
  );
}
