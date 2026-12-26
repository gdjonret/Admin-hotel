import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { MdAdd } from 'react-icons/md';
import './bookings.css';
import * as api from '../../api/reservations';
import { getAllRooms } from '../../api/rooms';
import { NothingFound, SearchField } from '../../components/Search';
import Tabs from '../../components/Tabs';
import { QuestionWindow } from '../../components/forms/FormWindow';
import { useRooms } from '../../context/RoomContext';
import { useRole } from '../../hooks/useRole';
import { useTaxCalculation } from '../../hooks/useTaxCalculation';
import { todayYmdTZ } from '../../lib/dates';
import { formatFCFA, formatNumber, formatRoomType } from '../../lib/formatters';
import { GOOD, LATE } from '../../lib/statusColors';
import eventBus, { EVENTS } from '../../utils/eventBus';
import { toast } from '../../utils/toast';
import BookingPanel from './BookingPanel';
import AddReservationModal from './components/modals/AddReservationModal';
import AssignRoomModal from './components/modals/AssignRoomModal';
import ChargeModal from './components/modals/ChargeModal';
import CheckInConfirmModal from './components/modals/CheckInConfirmModal';
import CheckOutConfirmModal from './components/modals/CheckOutConfirmModal';
import EditReservationModal from './components/modals/EditReservationModal';
import PaymentHistoryModal from './components/modals/PaymentHistoryModal';
import ReceiptModal from './components/modals/ReceiptModal';
import ViewReservationModal from './components/modals/ViewReservationModal';
import { useBookings } from './components/hooks/useBookings';
import {
  CURRENT, FILTERS, PAST, TABS, reasonOf, rowsFor, statusOf, stayOf, stayText, tabFromLink, tabOf, toBooking, totalOf
} from './bookings';

const ROWS_SHOWN = 50;

const EMPTY = {
  all: 'Aucune réservation en cours ou à venir.',
  past: 'Aucun séjour terminé.',
  cancelled: 'Aucune réservation annulée et aucun client absent.'
};

export default function Reservations() {
  const { isAdmin } = useRole();
  const { getRoomPrice, rooms } = useRooms();
  const { calculateTaxes } = useTaxCalculation();
  const { bookings, status, reload } = useBookings();
  const [params, setParams] = useSearchParams();
  const { state: link } = useLocation();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [shown, setShown] = useState(ROWS_SHOWN);
  const [openWindow, setOpenWindow] = useState(null); // { name, booking }
  const [question, setQuestion] = useState(null);
  const [busy, setBusy] = useState(false);
  const panelTitle = useRef(null);
  const lastRow = useRef(null);

  const today = todayYmdTZ('Africa/Ndjamena');
  const tab = tabFromLink(params.get('tab'));
  const searching = search.trim() !== '';
  const filter = tab === CURRENT && FILTERS[params.get('only')]; // chosen on the home page
  const rows = rowsFor(bookings, tab, search, today, filter);
  const selected = bookings.find((booking) => booking.id === selectedId);
  const totalFor = (booking) => totalOf(booking, calculateTaxes, getRoomPrice, today);

  const lookFor = (text) => {
    setSearch(text);
    setSelectedId(null);
    setShown(ROWS_SHOWN);
  };

  const show = (name, booking) => setOpenWindow({ name, booking });
  const closeWindow = () => setOpenWindow(null);

  const changeTab = useCallback((name) => {
    setParams({ tab: name });
    setSelectedId(null);
    setSearch('');
    setShown(ROWS_SHOWN);
  }, [setParams]);

  // Buttons of the dashboard open a booking, and its window when the booking allows it
  const action = params.get('action');
  const linkedId = params.get('bookingId');
  const linkedRoomId = params.get('roomId');
  useEffect(() => {
    if (!action) return;
    if (action === 'new') {
      setOpenWindow({ name: 'add', room: rooms.find((room) => String(room.id) === linkedRoomId), guest: link?.guest });
      setParams({ tab }, { replace: true });
      return;
    }
    if (status !== 'ready') return;
    const booking = bookings.find((item) => String(item.id) === linkedId);
    if (booking) {
      setSelectedId(booking.id);
      if (action === 'checkin' && booking.status === 'CONFIRMED') setOpenWindow({ name: 'checkin', booking });
      if (action === 'checkout' && booking.status === 'CHECKED_IN') setOpenWindow({ name: 'checkout', booking });
    } else {
      toast.error("Cette réservation n’a pas été trouvée.");
    }
    setParams({ tab: booking ? tabOf(booking) : tab }, { replace: true });
  }, [action, linkedId, linkedRoomId, link, status, bookings, rooms, tab, setParams]);

  const windowOpen = Boolean(openWindow || question);
  const reached = useRef(null);
  useEffect(() => {
    // A window opened together with the panel keeps the keyboard until it closes
    if (windowOpen || reached.current === selectedId) return;
    reached.current = selectedId;
    if (selectedId == null) return;
    panelTitle.current?.focus({ preventScroll: true });
    panelTitle.current?.scrollIntoView?.({ block: 'nearest' });
  }, [selectedId, windowOpen]);

  const closePanel = useCallback(() => {
    setSelectedId(null);
    lastRow.current?.focus();
  }, []);

  useEffect(() => {
    if (selectedId == null || openWindow || question) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') closePanel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedId, openWindow, question, closePanel]);

  /** Sends one change, then shows the server's version of the booking. */
  const run = async (change, done, failed) => {
    setBusy(true);
    try {
      await change();
      toast.success(done);
      closeWindow();
      eventBus.emit(EVENTS.ROOM_UPDATED);
      return true;
    } catch (error) {
      toast.error(reasonOf(error, failed));
      return false;
    } finally {
      await reload();
      setBusy(false);
    }
  };

  const follow = (booking, name) => {
    // The booking may have moved to another list: stay with it
    setSelectedId(booking.id);
    setSearch('');
    setParams({ tab: name }, { replace: true });
  };

  const confirmBooking = (booking) => run(
    () => api.confirmReservation(booking.id),
    `La réservation de ${booking.guestName} est confirmée.`,
    "La réservation n’a pas pu être confirmée. Veuillez réessayer."
  );

  const restoreBooking = async (booking) => {
    const restored = await run(
      () => api.restoreNoShowReservation(booking.id).catch((error) => {
        throw Object.assign(error, { response: { data: error.message } });
      }),
      'Réservation restaurée. Vous pouvez maintenant enregistrer son arrivée.',
      'Impossible de restaurer cette réservation.'
    );
    if (restored) follow(booking, CURRENT);
  };

  const askToCancel = (booking) => {
    const paid = Number(booking.amountPaid || 0);
    setQuestion({
      title: 'Annuler la réservation ?',
      message: `${booking.roomNumber ? `La chambre ${booking.roomNumber} sera de nouveau libre pour ces dates.` : 'Le client ne sera plus attendu.'}${
        paid > 0 ? ` Un paiement de ${formatFCFA(paid)} est déjà enregistré.` : ''}`,
      booking,
      confirmText: 'Oui, annuler',
      cancelText: 'Garder',
      onConfirm: async () => {
        setQuestion(null);
        const cancelled = await run(
          () => api.cancelReservation(booking.id),
          `La réservation de ${booking.guestName} est annulée.`,
          "La réservation n’a pas pu être annulée. Veuillez réessayer."
        );
        if (cancelled) setSelectedId(null);
      }
    });
  };

  const askToDelete = (booking) => setQuestion({
    title: 'Supprimer la réservation ?',
    message: "Elle n’apparaîtra plus dans les listes.",
    booking,
    confirmText: 'Supprimer',
    cancelText: 'Garder',
    onConfirm: async () => {
      setQuestion(null);
      const deleted = await run(
        () => api.deleteReservation(booking.id),
        `La réservation de ${booking.guestName} est supprimée.`,
        "La réservation n’a pas pu être supprimée."
      );
      if (deleted) setSelectedId(null);
    }
  });

  const showReceipt = async (booking) => {
    try {
      show('receipt', toBooking(await api.fetchReservationById(booking.id)));
    } catch (error) {
      toast.error("Le reçu n’a pas pu être ouvert. Veuillez réessayer.");
    }
  };

  const act = (id, booking) => {
    const direct = { confirm: confirmBooking, restore: restoreBooking, cancel: askToCancel, delete: askToDelete, receipt: showReceipt };
    return direct[id] ? direct[id](booking) : show(id, booking);
  };

  /** The next step of a booking, offered at the bottom of its details. */
  const mainAction = (booking) => {
    const next = {
      PENDING: ['confirm', 'Confirmer la réservation'],
      CONFIRMED: ['checkin', "Enregistrer l’arrivée"],
      CHECKED_IN: ['checkout', 'Enregistrer le départ'],
      CHECKED_OUT: ['receipt', 'Voir le reçu']
    }[booking.status];
    return next && { label: next[1], run: () => act(next[0], booking) };
  };

  // The arrival and departure windows show their own errors, so these let them through
  const saveArrival = async (payload) => {
    const { booking } = openWindow;
    await api.checkInReservation(payload.id, payload);
    toast.success(`L’arrivée de ${booking.guestName} est enregistrée.`);
    eventBus.emit(EVENTS.ROOM_UPDATED);
    await reload();
    follow(booking, CURRENT);
  };

  const saveDeparture = async (payload) => {
    const { booking } = openWindow;
    await api.checkOutReservation(payload.id, payload);
    toast.success(`Le départ de ${booking.guestName} est enregistré.`);
    eventBus.emit(EVENTS.ROOM_UPDATED);
    await reload();
    follow(booking, PAST);
  };

  const saveRoom = (roomNumber) => run(async () => {
    const rooms = await getAllRooms();
    const room = rooms.find((item) => String(item.number) === String(roomNumber));
    if (!room) throw new Error('Chambre introuvable');
    await api.assignRoom(openWindow.booking.id, room.id);
    eventBus.emit(EVENTS.ROOM_ASSIGNED);
  }, `La chambre ${roomNumber} est attribuée à ${openWindow.booking.guestName}.`,
  "La chambre n’a pas pu être attribuée. Veuillez réessayer.");

  const saveEdit = (changes) => run(
    () => api.updateReservation(changes.id, changes),
    `La réservation de ${changes.guestName} est modifiée.`,
    "La réservation n’a pas pu être modifiée. Veuillez réessayer."
  );

  const saveCharge = (charge) => run(
    () => api.addCharge(openWindow.booking.id, charge),
    `Les frais de ${formatFCFA(charge.amount)} sont ajoutés.`,
    "Les frais n’ont pas pu être ajoutés. Veuillez réessayer."
  );

  const subtitle = new Date().toLocaleDateString('fr-FR', {
    timeZone: 'Africa/Ndjamena', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
  const payment = !searching && tab === PAST;
  const { name: windowName, booking: windowBooking } = openWindow || {};
  const liveBooking = windowBooking && (bookings.find((item) => item.id === windowBooking.id) || windowBooking);

  const stateOf = (booking) => {
    if (!payment) return statusOf(booking, today);
    const left = totalFor(booking) - Number(booking.amountPaid || 0);
    return left > 0 ? { label: `Reste ${formatNumber(left)}`, color: LATE } : { label: 'Payé', color: GOOD };
  };

  const list = () => {
    if (status === 'loading') return <p className="bk-message" role="status">Chargement des réservations…</p>;
    if (status === 'error' && bookings.length === 0) {
      return (
        <div className="bk-message" role="alert">
          <p>Les réservations n’ont pas pu être chargées. Vérifiez la connexion Internet, puis réessayez.</p>
          <button type="button" className="bk-secondary" onClick={reload}>Réessayer</button>
        </div>
      );
    }
    if (rows.length === 0) {
      if (searching) return <NothingFound onClear={() => lookFor('')}>Aucune réservation ne correspond à « {search.trim()} ».</NothingFound>;
      return <p className="bk-message">{filter ? filter.empty : EMPTY[tab]}</p>;
    }
    return (
      <>
        <div className="bk-row bk-head" aria-hidden="true">
          <span>Client</span><span>Séjour</span><span>Chambre</span><span>{payment ? 'Paiement' : 'Statut'}</span><span>Total (FCFA)</span>
        </div>
        <ul>
          {rows.slice(0, shown).map((booking) => {
            const state = stateOf(booking);
            const waiting = !booking.roomNumber && tabOf(booking) === CURRENT;
            return (
              <li key={booking.id}>
                <button
                  type="button"
                  className={`bk-row${booking.id === selectedId ? ' bk-selected' : ''}`}
                  aria-expanded={booking.id === selectedId}
                  onClick={(event) => { lastRow.current = event.currentTarget; setSelectedId(booking.id); }}
                >
                  <span className="bk-name">{booking.guestName || 'Client'}</span>
                  <span className="bk-stay">{stayText(stayOf(booking), today)}</span>
                  <span className={`bk-room${waiting ? ' bk-muted' : ''}`}>
                    {booking.roomNumber && <span className="bk-phone-only">Chambre </span>}
                    {booking.roomNumber || (waiting ? 'À choisir' : formatRoomType(booking.roomType))}
                  </span>
                  <span className="bk-state" style={{ '--dot': state.color }}>{state.label}</span>
                  <span className="bk-total">{formatNumber(totalFor(booking))}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {rows.length > shown && (
          <button type="button" className="bk-more" onClick={() => setShown(shown + ROWS_SHOWN)}>
            Afficher plus de réservations
          </button>
        )}
      </>
    );
  };

  return (
    <div className="bk-page">
      <header className="bk-header">
        <div>
          <h1>Réservations</h1>
          <p>{subtitle}</p>
        </div>
        <button type="button" className="bk-new" onClick={() => show('add')}>
          <MdAdd size={20} aria-hidden="true" /> Nouvelle réservation
        </button>
      </header>

      <div className="bk-tools">
        <Tabs label="Listes de réservations">
          {TABS.map(({ id, label, more }) => {
            const active = !searching && id === tab;
            return (
              <button key={id} type="button" className={active ? 'bk-active' : ''}
                aria-current={active ? 'true' : undefined} onClick={() => changeTab(id)}>
                {label}{more && <span className="bk-wide-only">{more}</span>}
              </button>
            );
          })}
        </Tabs>
        <SearchField label="Rechercher une réservation" placeholder="Nom, téléphone, chambre…" value={search} onChange={lookFor} />
      </div>

      {status === 'error' && bookings.length > 0 && (
        <div className="bk-warning" role="alert">
          <span>La liste n’a pas pu être mise à jour. Elle peut être ancienne.</span>
          <button type="button" className="bk-secondary" onClick={reload}>Réessayer</button>
        </div>
      )}
      {searching && status !== 'loading' && rows.length > 0 && (
        <p className="bk-found" role="status">
          {rows.length} résultat{rows.length > 1 ? 's' : ''} dans toutes les réservations
        </p>
      )}

      {filter && !searching && status !== 'loading' && (
        <p className="bk-found bk-filter" role="status">
          {filter.label} <button type="button" onClick={() => changeTab(CURRENT)}>Tout afficher</button>
        </p>
      )}

      <section className={`bk-box${selected ? ' bk-with-panel' : ''}`} aria-label="Liste des réservations">
        <div className="bk-list">{list()}</div>
        {selected && (
          <BookingPanel
            key={selected.id}
            booking={selected}
            today={today}
            total={totalFor(selected)}
            recorded={totalOf(selected, calculateTaxes, getRoomPrice)}
            isAdmin={isAdmin}
            busy={busy}
            onAction={act}
            onClose={closePanel}
            titleRef={panelTitle}
          />
        )}
      </section>

      {windowName === 'add' && (
        <AddReservationModal
          room={openWindow.room}
          guest={openWindow.guest}
          onClose={closeWindow}
          onSubmitSuccess={async (created, keepsRoom) => {
            const { room } = openWindow;
            closeWindow();
            if (keepsRoom) {
              await api.assignRoom(created.id, room.id).then(() => eventBus.emit(EVENTS.ROOM_ASSIGNED)).catch((error) => toast.error(
                `La réservation est créée, mais sans la chambre ${room.number}. ${reasonOf(error, 'Choisissez une chambre dans ses détails.')}`
              ));
            }
            await reload();
            follow({ id: Number(created.id) }, CURRENT);
          }}
        />
      )}
      {windowName === 'edit' && (
        <EditReservationModal reservation={windowBooking} onClose={closeWindow} onSave={saveEdit}
          onAssignRoom={() => show('room', windowBooking)} />
      )}
      {windowName === 'details' && (
        <ViewReservationModal reservation={liveBooking} onClose={closeWindow} action={mainAction(liveBooking)} />
      )}
      {windowName === 'payments' && (
        <PaymentHistoryModal reservation={liveBooking} onClose={closeWindow} onRefresh={reload} />
      )}
      {windowName === 'charge' && (
        <ChargeModal reservation={windowBooking} total={totalFor(windowBooking)} onClose={closeWindow} onSubmit={saveCharge} />
      )}
      {/* A room can be attributed in this window even when the arrival is not recorded */}
      {windowName === 'checkin' && (
        <CheckInConfirmModal reservation={windowBooking} onClose={() => { closeWindow(); reload(); }} onConfirm={saveArrival} />
      )}
      {windowName === 'checkout' && (
        <CheckOutConfirmModal reservation={windowBooking} onClose={closeWindow} onConfirm={saveDeparture} />
      )}
      {windowName === 'room' && (
        <AssignRoomModal reservation={windowBooking} onClose={closeWindow} onAssign={saveRoom} />
      )}
      {windowName === 'receipt' && <ReceiptModal reservation={windowBooking} onClose={closeWindow} />}
      {question && (
        <QuestionWindow
          danger
          title={question.title}
          subtitle={`${question.booking.guestName}, ${stayText(stayOf(question.booking), today)}`}
          confirmText={question.confirmText}
          cancelText={question.cancelText}
          onConfirm={question.onConfirm}
          onCancel={() => setQuestion(null)}
        >
          <p>{question.message}</p>
        </QuestionWindow>
      )}
    </div>
  );
}
