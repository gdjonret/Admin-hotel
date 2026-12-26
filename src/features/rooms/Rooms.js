import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdAdd } from 'react-icons/md';
import '../reservations/bookings.css';
import './rooms.css';
import * as api from '../../api/rooms';
import Tabs from '../../components/Tabs';
import { useRooms } from '../../context/RoomContext';
import { useRole } from '../../hooks/useRole';
import { todayYmdTZ } from '../../lib/dates';
import { formatRoomType } from '../../lib/formatters';
import { toast } from '../../utils/toast';
import { reasonOf } from '../reservations/bookings';
import { useBookings } from '../reservations/components/hooks/useBookings';
import RoomPanel from './RoomPanel';
import { CloseQuestion, DeleteQuestion, RoomForm } from './RoomWindows';
import { ALL, CLOSED, EXPECTED, FREE, GROUPS, OCCUPIED, guestText, nextText, roomDay, withoutRoom } from './roomDay';

const EMPTY = {
  [ALL]: 'Aucune chambre. Ajoutez la première.',
  [FREE]: "Aucune chambre n’est libre aujourd’hui.",
  [OCCUPIED]: "Aucune chambre n’est occupée.",
  [EXPECTED]: "Aucune arrivée n’est attendue aujourd’hui dans une chambre déjà choisie.",
  [CLOSED]: "Aucune chambre n’est hors service."
};

export default function Rooms() {
  const { isAdmin } = useRole();
  const { rooms, loading, error, refetch } = useRooms();
  const { bookings, status, reload } = useBookings();
  const navigate = useNavigate();
  const [group, setGroup] = useState(ALL);
  const [selectedId, setSelectedId] = useState(null);
  const [openWindow, setOpenWindow] = useState(null); // 'add', 'edit', 'close' or 'delete'
  const [busy, setBusy] = useState(false);
  const panelTitle = useRef(null);
  const lastRow = useRef(null);
  const latest = useRef(refetch);
  latest.current = refetch;

  // The rooms may have changed since they were last loaded
  useEffect(() => {
    latest.current();
    const onVisible = () => { if (document.visibilityState === 'visible') latest.current(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const today = todayYmdTZ('Africa/Ndjamena');
  const all = rooms.map((room) => ({ room, day: roomDay(room, bookings, today) }));
  const rows = group === ALL ? all : all.filter(({ day }) => day.group === group);
  const selected = all.find(({ room }) => room.id === selectedId);
  const waiting = withoutRoom(bookings, today);
  const failed = (status === 'error' && bookings.length === 0) || (error && rooms.length === 0);
  const ready = !failed && status !== 'loading' && !(loading && rooms.length === 0);

  useEffect(() => {
    if (selectedId == null) return;
    panelTitle.current?.focus({ preventScroll: true });
    panelTitle.current?.scrollIntoView?.({ block: 'nearest' });
  }, [selectedId]);

  const closePanel = useCallback(() => {
    setSelectedId(null);
    lastRow.current?.focus();
  }, []);

  useEffect(() => {
    if (selectedId == null || openWindow) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') closePanel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedId, openWindow, closePanel]);

  const refresh = () => Promise.all([refetch(), reload()]);

  /** Sends one change, then shows the server's version of the rooms. */
  const run = async (change, done, refused) => {
    setOpenWindow(null);
    setBusy(true);
    try {
      await change();
      toast.success(done);
      return true;
    } catch (problem) {
      toast.error(reasonOf(problem, refused));
      return false;
    } finally {
      await refresh();
      setBusy(false);
    }
  };

  const setInService = (room, inService) => run(
    () => api.setRoomInService(room.id, inService),
    `La chambre ${room.number} est ${inService ? 'de nouveau en service' : 'hors service'}.`,
    `La chambre ${room.number} n’a pas pu être changée. Veuillez réessayer.`
  );

  const removeRoom = async (room) => {
    const removed = await run(() => api.deleteRoom(room.id), `La chambre ${room.number} est supprimée.`,
      "La chambre n’a pas pu être supprimée. Veuillez réessayer.");
    if (removed) setSelectedId(null);
  };

  // The window shows a refusal itself, so this lets it through
  const saveRoom = async (values) => {
    const room = openWindow === 'edit' ? selected.room : null;
    const saved = await (room ? api.updateRoom(room.id, values) : api.createRoom(values));
    toast.success(room ? `La chambre ${values.number} est modifiée.` : `La chambre ${values.number} est ajoutée.`);
    setOpenWindow(null);
    await refresh();
    if (!room) {
      setGroup(ALL);
      setSelectedId(saved.id);
    }
  };

  const act = (id) => {
    const { room, day } = selected;
    if (id === 'booking') navigate(`/reservations?action=open&bookingId=${day.booking.id}`);
    else if (id === 'reserve') navigate(`/reservations?action=new&roomId=${room.id}`);
    else if (id === 'open') setInService(room, true);
    else setOpenWindow(id);
  };

  const list = () => {
    if (failed) {
      return (
        <div className="bk-message" role="alert">
          <p>Les chambres n’ont pas pu être chargées. Vérifiez la connexion Internet, puis réessayez.</p>
          <button type="button" className="bk-secondary" onClick={refresh}>Réessayer</button>
        </div>
      );
    }
    if (!ready) return <p className="bk-message" role="status">Chargement des chambres…</p>;
    if (rows.length === 0) return <p className="bk-message">{EMPTY[group]}</p>;
    return (
      <>
        <div className="bk-row bk-head" aria-hidden="true">
          <span>Chambre</span><span>Type</span><span>Aujourd’hui</span><span>Client</span><span>Prochaine arrivée</span>
        </div>
        <ul>
          {rows.map(({ room, day }) => (
            <li key={room.id}>
              <button
                type="button"
                className={`bk-row${room.id === selectedId ? ' bk-selected' : ''}`}
                aria-expanded={room.id === selectedId}
                onClick={(event) => { lastRow.current = event.currentTarget; setSelectedId(room.id); }}
              >
                <span className="bk-name"><span className="bk-phone-only">Chambre </span>{room.number}</span>
                <span className="bk-room">{formatRoomType(room.type)}</span>
                <span className="bk-state" style={{ '--dot': day.color }}>{day.label}</span>
                <span className="bk-stay">{guestText(day, today)}</span>
                <span className="rm-date">{nextText(day, today)}</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  };

  const { room, day } = selected || {};
  const windows = {
    add: () => <RoomForm onSave={saveRoom} onClose={() => setOpenWindow(null)} />,
    edit: () => <RoomForm room={room} onSave={saveRoom} onClose={() => setOpenWindow(null)} />,
    close: () => <CloseQuestion room={room} day={day} today={today} onConfirm={() => setInService(room, false)} onCancel={() => setOpenWindow(null)} />,
    delete: () => <DeleteQuestion room={room} day={day} today={today} onConfirm={() => removeRoom(room)} onCancel={() => setOpenWindow(null)} />
  };

  return (
    <div className="bk-page">
      <header className="bk-header">
        <div>
          <h1>Chambres</h1>
          <p>{new Date().toLocaleDateString('fr-FR', { timeZone: 'Africa/Ndjamena', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        {isAdmin && (
          <button type="button" className="bk-new" onClick={() => setOpenWindow('add')}>
            <MdAdd size={20} aria-hidden="true" /> Ajouter une chambre
          </button>
        )}
      </header>

      <div className="bk-tools">
        <Tabs label="Listes de chambres">
          {GROUPS.map((name) => (
            <button key={name} type="button" className={name === group ? 'bk-active' : ''} aria-current={name === group ? 'true' : undefined}
              onClick={() => { setGroup(name); setSelectedId(null); }}>
              {name}{ready && <span className="rm-count"> {name === ALL ? all.length : all.filter((item) => item.day.group === name).length}</span>}
            </button>
          ))}
        </Tabs>
      </div>

      {ready && waiting > 0 && (
        <p className="rm-waiting">
          {waiting > 1 ? `${waiting} clients attendus aujourd’hui n’ont` : "1 client attendu aujourd’hui n’a"} pas encore de chambre.{' '}
          <button type="button" onClick={() => navigate('/reservations')}>Voir les réservations</button>
        </p>
      )}

      <section className={`bk-box rm-box${selected ? ' bk-with-panel' : ''}`} aria-label="Liste des chambres">
        <div className="bk-list">{list()}</div>
        {selected && ready && (
          <RoomPanel key={room.id} room={room} day={day} today={today} isAdmin={isAdmin} busy={busy}
            onAction={act} onClose={closePanel} titleRef={panelTitle} />
        )}
      </section>

      {openWindow && (openWindow === 'add' || selected) && windows[openWindow]()}
    </div>
  );
}
