// Add or change a type of room, on one page.
import React, { useRef, useState } from 'react';
import { MdAdd, MdClose } from 'react-icons/md';
import http from '../../api/http';
import FormWindow, { Section, showFirstError } from '../../components/forms/FormWindow';
import { MoneyField, SelectField, TextField } from '../../components/forms/fields';
import { formatRoomType } from '../../lib/formatters';
import { reasonOf } from '../reservations/bookings';
import { preparePhoto, sendPhoto } from './photos';
import { DEFAULT_EQUIPMENT, equipmentJson, equipmentOf, hasLine, photoUrl, photosOf, websiteName } from './typeDetails';

const MIN_PHOTOS = 3;
const MAX_PHOTOS = 10;
const LOW_PRICE = 5000;
const CAPACITIES = Array.from({ length: 10 }, (_, index) => [String(index + 1), index ? `${index + 1} personnes` : '1 personne']);

export default function RoomTypeForm({ type, count, nextOrder, onSaved, onDelete, onClose }) {
  const [form, setForm] = useState({
    name: type?.name.trim() || '',
    baseRate: type ? Number(type.baseRate) : '',
    capacity: String(type?.capacity || 2),
    active: type ? type.active : true
  });
  // A photo is { url } once on the server, { file, preview } before
  const [photos, setPhotos] = useState(() => photosOf(type).map((url) => ({ url })));
  const [equipment, setEquipment] = useState(() => equipmentOf(type ? type.amenitiesJson : DEFAULT_EQUIPMENT));
  const [other, setOther] = useState('');
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false);
  const picker = useRef(null);

  const set = (name) => (value) => {
    setForm((before) => ({ ...before, [name]: value }));
    setErrors(({ [name]: fixed, ...others }) => others);
  };
  const field = (name) => ({ value: form[name], onChange: set(name), error: errors[name] });

  const changePhotos = (next) => {
    setPhotos(next);
    setErrors(({ photos: fixed, ...others }) => others);
  };

  const addPhotos = async (event) => {
    const files = [...event.target.files];
    event.target.value = '';
    if (files.length === 0) return;
    const room = MAX_PHOTOS - photos.length;
    setReading(true);
    const read = await Promise.allSettled(files.slice(0, room).map(preparePhoto));
    changePhotos([...photos, ...read.filter((item) => item.status === 'fulfilled').map((item) => item.value)]);
    setReading(false);
    if (read.some((item) => item.status === 'rejected')) setErrors({ ...errors, photos: "Un des fichiers n’est pas une photo lisible (JPEG, PNG ou WebP)." });
    else if (files.length > room) setErrors({ ...errors, photos: `${MAX_PHOTOS} photos au maximum : les suivantes n’ont pas été ajoutées.` });
  };

  const addOther = () => {
    const text = other.trim();
    if (!text) return;
    const known = hasLine(equipment, text);
    setEquipment(known
      ? equipment.map((line) => (line === known ? { ...line, checked: true } : line))
      : [...equipment, { value: text, label: text, list: 'equipment', checked: true }]);
    setOther('');
  };

  const save = async () => {
    const found = {
      ...(form.name.trim().length < 3 && { name: 'Entrez un nom de 3 lettres au moins' }),
      ...(!(form.baseRate > 0) && { baseRate: 'Entrez le prix par nuit' }),
      ...(photos.length < MIN_PHOTOS && { photos: `Ajoutez au moins ${MIN_PHOTOS} photos` })
    };
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length > 0) {
      showFirstError();
      return;
    }
    setSaving(true);
    try {
      const sent = [...photos];
      for (let index = 0; index < sent.length; index += 1) {
        if (!sent[index].url) {
          sent[index] = { url: await sendPhoto(sent[index].file) };
          setPhotos([...sent]); // a second try must not send it again
        }
      }
      const urls = sent.map((photo) => photo.url);
      const changes = {
        ...type,
        // Bookings are tied to the exact name: it only changes when it was really edited
        name: type?.name.trim() === form.name.trim() ? type.name : form.name.trim(),
        baseRate: form.baseRate,
        capacity: Number(form.capacity),
        active: form.active,
        sortOrder: type ? type.sortOrder : nextOrder,
        amenitiesJson: equipmentJson(equipment),
        images: JSON.stringify(urls),
        featuredImage: urls[0]
      };
      if (type) await http.put(`/api/admin/room-types/${type.id}`, changes);
      else await http.post('/api/admin/room-types', changes);
      await onSaved(changes.name.trim());
    } catch (error) {
      const photoRefused = error.response?.data?.error; // only the photos answer this way
      setProblem(photoRefused || reasonOf(error, "Le type de chambre n’a pas pu être enregistré. Veuillez réessayer."));
      setSaving(false);
    }
  };

  const shownName = websiteName(form.name);

  return (
    <FormWindow
      size="medium"
      title={type ? 'Modifier le type de chambre' : 'Ajouter un type de chambre'}
      subtitle={type && `${formatRoomType(type.name)}, ${count} chambre${count > 1 ? 's' : ''}`}
      error={problem}
      busy={saving}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <button type="button" className="fw-button" onClick={onClose} disabled={saving}>Annuler</button>
          <button type="submit" className="fw-button fw-primary" disabled={saving || reading}>
            {saving ? 'Enregistrement…' : type ? 'Enregistrer' : 'Ajouter le type'}
          </button>
        </>
      )}
    >
      <Section>
        <div className="fw-stack">
          <TextField label="Nom" maxLength={100} autoComplete="off" {...field('name')}
            help={shownName && shownName !== form.name.trim() ? `Le site affiche « ${shownName} ».` : undefined} />
          <div className="fw-grid">
            <MoneyField label="Prix par nuit (FCFA)" {...field('baseRate')}
              help={form.baseRate > 0 && form.baseRate < LOW_PRICE ? 'Ce prix est très bas. Vérifiez les zéros.' : 'Les réservations déjà faites gardent leur prix.'} />
            <SelectField label="Personnes maximum" options={CAPACITIES} {...field('capacity')} />
          </div>
        </div>
      </Section>

      <Section title="Photos" action={<span>{photos.length} sur {MAX_PHOTOS}</span>}>
        <ul className="ty-photos">
          {photos.map((photo, index) => (
            <li key={photo.url || photo.preview}>
              <button type="button" className="ty-photo" disabled={index === 0 || saving}
                aria-label={index === 0 ? 'Photo principale' : `Mettre la photo ${index + 1} en premier`}
                onClick={() => changePhotos([photo, ...photos.filter((item) => item !== photo)])}>
                <img src={photo.preview || photoUrl(photo.url)} alt="" />
              </button>
              {index === 0 && <span>Principale</span>}
              <button type="button" className="ty-remove" aria-label={`Retirer la photo ${index + 1}`} disabled={saving}
                onClick={() => changePhotos(photos.filter((item) => item !== photo))}>
                <MdClose size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
          {photos.length < MAX_PHOTOS && (
            <li>
              <button type="button" className="ty-add" data-invalid={errors.photos ? true : undefined} disabled={reading || saving}
                onClick={() => picker.current.click()}>
                <MdAdd size={20} aria-hidden="true" /> {reading ? 'Lecture…' : 'Ajouter'}
              </button>
            </li>
          )}
        </ul>
        <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={addPhotos} aria-label="Choisir des photos" />
        {errors.photos ? <p className="fw-error" role="alert">{errors.photos}</p>
          : photos.length > 1 && <p className="ty-help">Cliquez sur une photo pour la mettre en premier.</p>}
      </Section>

      <Section title="Dans la chambre">
        <div className="ty-equipment">
          {equipment.map((line) => (
            <label key={line.value} className="fw-check">
              <input type="checkbox" checked={line.checked}
                onChange={() => setEquipment(equipment.map((item) => (item === line ? { ...item, checked: !item.checked } : item)))} />
              {line.label}
            </label>
          ))}
        </div>
        <div className="ty-other">
          <TextField label="Autre équipement" optional placeholder="Exemple : balcon" maxLength={60} value={other} onChange={setOther}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addOther(); } }} />
          <button type="button" className="fw-button" onClick={addOther} disabled={!other.trim()}>Ajouter</button>
        </div>
      </Section>

      <Section title="Options">
        <label className="fw-check">
          <input type="checkbox" checked={form.active} onChange={() => set('active')(!form.active)} />
          Proposer ce type sur le site de réservation
        </label>
        {type && <button type="button" className="fw-link ty-delete" onClick={onDelete} disabled={saving}>Supprimer ce type</button>}
      </Section>
    </FormWindow>
  );
}
