import React, { useCallback, useEffect, useState } from 'react';
import { MdAdd } from 'react-icons/md';
import '../reservations/bookings.css';
import './RoomTypes.css';
import http from '../../api/http';
import FormWindow, { QuestionWindow, Section } from '../../components/forms/FormWindow';
import { formatFCFA, formatRoomType } from '../../lib/formatters';
import { GOOD, QUIET } from '../../lib/statusColors';
import eventBus, { EVENTS } from '../../utils/eventBus';
import { toast } from '../../utils/toast';
import { reasonOf } from '../reservations/bookings';
import RoomTypeForm from './RoomTypeForm';
import { photoUrl, photosOf } from './typeDetails';

const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;

export default function RoomTypes() {
  const [types, setTypes] = useState([]);
  const [counts, setCounts] = useState({});
  const [status, setStatus] = useState('loading');
  const [openWindow, setOpenWindow] = useState(null); // { name: 'form' or 'delete', type }

  const load = useCallback(async () => {
    try {
      const [{ data: loaded }, { data: rooms }] = await Promise.all([http.get('/api/admin/room-types'), http.get('/api/admin/rooms')]);
      setTypes([...loaded].sort((a, b) => Number(a.baseRate) - Number(b.baseRate)));
      setCounts(rooms.reduce((all, room) => ({ ...all, [room.roomTypeId]: (all[room.roomTypeId] || 0) + 1 }), {}));
      setStatus('ready');
    } catch (error) {
      setStatus('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const close = () => setOpenWindow(null);

  const remove = async (type) => {
    close();
    try {
      await http.delete(`/api/admin/room-types/${type.id}`);
      toast.success(`Le type « ${formatRoomType(type.name)} » est supprimé.`);
      eventBus.emit(EVENTS.ROOM_TYPE_DELETED);
    } catch (error) {
      toast.error(reasonOf(error, "Le type de chambre n’a pas pu être supprimé. Veuillez réessayer."));
    }
    await load();
  };

  const list = () => {
    if (status === 'error' && types.length === 0) {
      return (
        <div className="bk-message" role="alert">
          <p>Les types de chambres n’ont pas pu être chargés. Vérifiez la connexion Internet, puis réessayez.</p>
          <button type="button" className="bk-secondary" onClick={load}>Réessayer</button>
        </div>
      );
    }
    if (status === 'loading') return <p className="bk-message" role="status">Chargement des types de chambres…</p>;
    if (types.length === 0) return <p className="bk-message">Aucun type de chambre. Ajoutez le premier.</p>;
    return (
      <ul className="ty-list">
        {types.map((type) => {
          const photos = photosOf(type);
          return (
            <li key={type.id}>
              {photos[0] ? <img src={photoUrl(photos[0])} alt="" /> : (
                <button type="button" className="ty-none" onClick={() => setOpenWindow({ name: 'form', type })}>
                  <MdAdd size={20} aria-hidden="true" /> Ajouter une photo
                </button>
              )}
              <div>
                <h2>{formatRoomType(type.name)}</h2>
                <p>{plural(type.capacity, 'personne')} maximum, {plural(counts[type.id] || 0, 'chambre')}</p>
                {photos.length > 0 && <p>{plural(photos.length, 'photo')}</p>}
                <p className="ty-visible" style={{ '--dot': type.active ? GOOD : QUIET }}>
                  {type.active ? 'Visible sur le site' : "N’est pas sur le site"}
                </p>
                <p className="ty-price">{formatFCFA(type.baseRate)} <small>la nuit</small></p>
              </div>
              <button type="button" className="bk-secondary" aria-label={`Modifier ${formatRoomType(type.name)}`}
                onClick={() => setOpenWindow({ name: 'form', type })}>Modifier</button>
            </li>
          );
        })}
      </ul>
    );
  };

  const { name, type } = openWindow || {};
  const used = type ? counts[type.id] || 0 : 0;

  return (
    <div className="bk-page">
      <header className="bk-header">
        <div>
          <h1>Types de chambres</h1>
          <p>Ce que vos clients voient sur le site de réservation</p>
        </div>
        <button type="button" className="bk-new" onClick={() => setOpenWindow({ name: 'form' })}>
          <MdAdd size={20} aria-hidden="true" /> Ajouter un type
        </button>
      </header>

      <section className="bk-box" aria-label="Liste des types de chambres">{list()}</section>

      {name === 'form' && (
        <RoomTypeForm
          type={type}
          count={used}
          nextOrder={Math.max(0, ...types.map((item) => item.sortOrder || 0)) + 1}
          onClose={close}
          onDelete={() => setOpenWindow({ name: 'delete', type })}
          onSaved={async (saved) => {
            toast.success(type ? `Le type « ${formatRoomType(saved)} » est modifié.` : `Le type « ${formatRoomType(saved)} » est ajouté.`);
            eventBus.emit(type ? EVENTS.ROOM_TYPE_UPDATED : EVENTS.ROOM_TYPE_CREATED);
            close();
            await load();
          }}
        />
      )}
      {name === 'delete' && (used > 0 ? (
        <FormWindow size="question" title="Ce type ne peut pas être supprimé" onClose={close}
          footer={<button type="button" className="fw-button fw-primary" onClick={close}>J’ai compris</button>}>
          <Section>
            <p>{used > 1 ? `${used} chambres sont` : '1 chambre est'} de ce type. Donnez-leur d’abord un autre type, ou retirez seulement ce type du site.</p>
          </Section>
        </FormWindow>
      ) : (
        <QuestionWindow danger title={`Supprimer le type « ${formatRoomType(type.name)} » ?`} confirmText="Supprimer" onConfirm={() => remove(type)} onCancel={close}>
          <p>Il disparaîtra du site de réservation.</p>
        </QuestionWindow>
      ))}
    </div>
  );
}
