import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MdAdd } from 'react-icons/md';
import '../reservations/bookings.css';
import './guests.css';
import { createGuest, deleteGuest, fetchGuests, updateGuest } from '../../api/guests';
import { NothingFound, SearchField } from '../../components/Search';
import Tabs from '../../components/Tabs';
import { QuestionWindow } from '../../components/forms/FormWindow';
import { useRooms } from '../../context/RoomContext';
import { useRole } from '../../hooks/useRole';
import { useTaxCalculation } from '../../hooks/useTaxCalculation';
import { todayYmdTZ } from '../../lib/dates';
import { formatCountry, formatFCFA, formatPhone } from '../../lib/formatters';
import { toast } from '../../utils/toast';
import { reasonOf, totalOf } from '../reservations/bookings';
import { useBookings } from '../reservations/components/hooks/useBookings';
import GuestForm from './GuestForm';
import GuestPanel from './GuestPanel';
import { ALL, COMING, GROUPS, HERE, OWING, byGuest, byStanding, inGroup, matches, nameOf, standing } from './guestStays';

const ROWS_SHOWN = 50;

const EMPTY = {
  [ALL]: "Aucun client pour l’instant. Ils s’ajoutent ici dès que leur réservation est confirmée.",
  [HERE]: "Aucun client n’est à l’hôtel.",
  [COMING]: "Aucun client n’est attendu.",
  [OWING]: 'Aucun client ne doit un paiement.'
};

/** The clients, refreshed when the page is seen again. */
const useGuests = () => {
  const [guests, setGuests] = useState([]);
  const [status, setStatus] = useState('loading');
  const load = useCallback(async () => {
    try {
      setGuests(await fetchGuests());
      setStatus('ready');
    } catch (error) {
      setStatus('error');
    }
  }, []);
  useEffect(() => {
    load();
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);
  return { guests, status, load };
};

export default function Guests() {
  const { isAdmin } = useRole();
  const { getRoomPrice } = useRooms();
  const { calculateTaxes } = useTaxCalculation();
  const { guests, status, load } = useGuests();
  const { bookings, status: bookingsStatus, reload } = useBookings();
  const navigate = useNavigate();
  const { state: link } = useLocation();
  const [group, setGroup] = useState(ALL);
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(ROWS_SHOWN);
  const [selectedId, setSelectedId] = useState(link?.guestId ?? null); // from Messagerie
  const [openWindow, setOpenWindow] = useState(null); // 'add', 'edit' or 'delete'
  const [busy, setBusy] = useState(false);
  const panelTitle = useRef(null);
  const lastRow = useRef(null);

  const today = todayYmdTZ('Africa/Ndjamena');
  const stays = useMemo(() => byGuest(bookings), [bookings]);
  const totalFor = (booking) => totalOf(booking, calculateTaxes, getRoomPrice, today);
  const all = guests.map((guest) => ({ guest, standing: standing(guest, stays, today, totalFor) })).sort(byStanding);

  const searching = search.trim() !== '';
  const rows = all.filter((row) => (searching ? matches(row.guest, search) : inGroup(row, group)));
  const selected = all.find(({ guest }) => guest.id === selectedId);
  const failed = (status === 'error' && guests.length === 0) || (bookingsStatus === 'error' && bookings.length === 0);
  const ready = !failed && status !== 'loading' && bookingsStatus !== 'loading';

  useEffect(() => {
    if (selectedId == null || !ready) return;
    panelTitle.current?.focus({ preventScroll: true });
    panelTitle.current?.scrollIntoView?.({ block: 'nearest' });
  }, [selectedId, ready]);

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

  const lookFor = (text) => {
    setSearch(text);
    setSelectedId(null);
    setShown(ROWS_SHOWN);
  };

  const refresh = () => Promise.all([load(), reload()]);

  // The window shows a refusal itself, so this lets it through
  const save = async (values) => {
    const guest = openWindow === 'edit' ? selected.guest : null;
    const saved = await (guest ? updateGuest(guest.id, values) : createGuest(values));
    toast.success(`${nameOf(saved)} est ${guest ? 'modifié' : 'ajouté'}.`);
    setOpenWindow(null);
    await refresh();
    if (!guest) {
      setGroup(ALL);
      setSearch('');
      setSelectedId(saved.id);
    }
  };

  const remove = async () => {
    const { guest } = selected;
    setOpenWindow(null);
    setBusy(true);
    try {
      await deleteGuest(guest.id);
      toast.success(`${nameOf(guest)} est supprimé.`);
      setSelectedId(null);
    } catch (error) {
      toast.error(reasonOf(error, "Le client n’a pas pu être supprimé. Veuillez réessayer."));
    }
    await refresh();
    setBusy(false);
  };

  const act = (id) => {
    if (id !== 'reserve') {
      setOpenWindow(id);
      return;
    }
    const { firstName, lastName, phone, email, city, country, zipCode } = selected.guest;
    const guest = { firstName, lastName, phone, email, city, country: formatCountry(country), zipCode };
    // Kept out of the address of the page: these are personal details
    navigate('/reservations?action=new', { state: { guest } });
  };

  const list = () => {
    if (failed) {
      return (
        <div className="bk-message" role="alert">
          <p>Les clients n’ont pas pu être chargés. Vérifiez la connexion Internet, puis réessayez.</p>
          <button type="button" className="bk-secondary" onClick={refresh}>Réessayer</button>
        </div>
      );
    }
    if (!ready) return <p className="bk-message" role="status">Chargement des clients…</p>;
    if (rows.length === 0) {
      if (searching) return <NothingFound onClear={() => lookFor('')}>Aucun client ne correspond à « {search.trim()} ».</NothingFound>;
      return <p className="bk-message">{EMPTY[group]}</p>;
    }
    return (
      <>
        <div className="bk-row bk-head" aria-hidden="true">
          <span>Client</span><span>Téléphone</span><span>Aujourd’hui</span><span>Séjours</span><span>Reste à payer</span>
        </div>
        <ul>
          {rows.slice(0, shown).map(({ guest, standing: { label, color, room, stays, due } }) => (
            <li key={guest.id}>
              <button
                type="button"
                className={`bk-row${guest.id === selectedId ? ' bk-selected' : ''}`}
                aria-expanded={guest.id === selectedId}
                onClick={(event) => { lastRow.current = event.currentTarget; setSelectedId(guest.id); }}
              >
                <span className="bk-name">{nameOf(guest)}</span>
                <span className="cl-phone">{formatPhone(guest.phone) || '—'}</span>
                <span className="cl-state" style={{ '--dot': color }}>{label}{room && `, chambre ${room}`}</span>
                <span className="cl-stays">{stays || '—'}</span>
                <span className={due > 0 ? '' : 'cl-nothing'}>{due > 0 ? formatFCFA(due) : '—'}</span>
              </button>
            </li>
          ))}
        </ul>
        {rows.length > shown && (
          <button type="button" className="bk-more" onClick={() => setShown(shown + ROWS_SHOWN)}>Afficher plus de clients</button>
        )}
      </>
    );
  };

  return (
    <div className="bk-page">
      <header className="bk-header">
        <div>
          <h1>Clients</h1>
          {ready && <p>{all.length} client{all.length > 1 ? 's enregistrés' : ' enregistré'}</p>}
        </div>
        <button type="button" className="bk-new" onClick={() => setOpenWindow('add')}>
          <MdAdd size={20} aria-hidden="true" /> Ajouter un client
        </button>
      </header>

      <div className="bk-tools">
        <Tabs label="Listes de clients">
          {GROUPS.map((name) => {
            const active = !searching && name === group;
            return (
              <button key={name} type="button" className={active ? 'bk-active' : ''} aria-current={active ? 'true' : undefined}
                onClick={() => { setGroup(name); setSearch(''); setSelectedId(null); setShown(ROWS_SHOWN); }}>
                {name}{ready && <span className="cl-count"> {all.filter((row) => inGroup(row, name)).length}</span>}
              </button>
            );
          })}
        </Tabs>
        <SearchField label="Rechercher un client" placeholder="Nom, téléphone, e-mail…" value={search} onChange={lookFor} />
      </div>

      <section className={`bk-box cl-box${selected && ready ? ' bk-with-panel' : ''}`} aria-label="Liste des clients">
        <div className="bk-list">{list()}</div>
        {selected && ready && (
          <GuestPanel key={selected.guest.id} {...selected} today={today} busy={busy} titleRef={panelTitle}
            canDelete={isAdmin && !selected.standing.isActive}
            onOpen={(booking) => navigate(`/reservations?action=open&bookingId=${booking.id}`)}
            onAction={act} onClose={closePanel} />
        )}
      </section>

      {openWindow === 'add' && <GuestForm onSave={save} onClose={() => setOpenWindow(null)} />}
      {openWindow === 'edit' && selected && <GuestForm guest={selected.guest} onSave={save} onClose={() => setOpenWindow(null)} />}
      {openWindow === 'delete' && selected && (
        <QuestionWindow danger title={`Supprimer ${nameOf(selected.guest)} ?`} confirmText="Supprimer"
          onConfirm={remove} onCancel={() => setOpenWindow(null)}>
          <p>Ce client disparaîtra de la liste. Ses anciennes réservations et ses reçus restent enregistrés.</p>
        </QuestionWindow>
      )}
    </div>
  );
}
