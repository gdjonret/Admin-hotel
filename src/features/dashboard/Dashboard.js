import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './components/dashboard-minimal.css';
import { getDashboardStats } from '../../api/dashboard';
import eventBus, { EVENTS } from '../../utils/eventBus';
import http from '../../api/http';
import { MdAdd, MdEventAvailable, MdWarning } from 'react-icons/md';
import PageLoading from '../../components/PageLoading';
import { useRooms } from '../../context/RoomContext';
import { useRole } from '../../hooks/useRole';
import { useTaxCalculation } from '../../hooks/useTaxCalculation';
import { addDaysYmd, todayYmdTZ } from '../../lib/dates';
import { formatFCFA, formatNumber } from '../../lib/formatters';
import { FILTERS, totalOf } from '../reservations/bookings';
import { useBookings } from '../reservations/components/hooks/useBookings';
import { alertMessage, alertTitle, roomLabel } from './dashboardText';
import {
  balancesFrom, balancesFromAlerts, hasArrived, hasLeft, isBalance, isLate, isLateArrival, movementsOf, tasksFrom, withDelay
} from './todaysWork';

const TASKS_SHOWN = 4;

// The full name of each button, and what is left of it on a phone
const ACTIONS = {
  checkin: { label: "Enregistrer l’arrivée", short: 'Arrivée' },
  checkout: { label: 'Enregistrer le départ', short: 'Départ' },
  confirm: { label: 'Voir la demande', short: 'Voir' }
};

/** What was received yesterday. Without an answer the line is left out. */
const receivedYesterday = async () => {
  const yesterday = addDaysYmd(todayYmdTZ(), -1);
  try {
    const { data } = await http.get('/api/admin/reports/period', { params: { from: yesterday, to: yesterday } });
    return data?.received ?? null;
  } catch (error) {
    return null;
  }
};

/** The first lines of a list, and a button for the others. */
function ShortList({ items, children }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className="day-list">{(all ? items : items.slice(0, TASKS_SHOWN)).map(children)}</ul>
      {items.length > TASKS_SHOWN && (
        <button type="button" className="day-link" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Voir moins' : `Voir tout (${items.length - TASKS_SHOWN} de plus)`}
        </button>
      )}
    </>
  );
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { isAdmin } = useRole();
  const { getRoomPrice } = useRooms();
  const { calculateTaxes, loading: taxesLoading } = useTaxCalculation();
  const { bookings, status: bookingsStatus, reload: loadBookings } = useBookings();
  // null until the figures have been received: zeros would look like an empty hotel
  const [stats, setStats] = useState(null);
  const [yesterday, setYesterday] = useState(null);
  const [arrivals, setArrivals] = useState([]);
  const [departures, setDepartures] = useState([]);
  const [pendingBookings, setPendingBookings] = useState([]);
  const [alerts, setAlerts] = useState([]);
  // Per section: 'loading' the first time, then 'ready' or 'error'
  const [status, setStatus] = useState({
    stats: 'loading', schedule: 'loading', alerts: 'loading'
  });

  const load = useCallback(async (section, request) => {
    try {
      await request();
      setStatus(prev => ({ ...prev, [section]: 'ready' }));
    } catch (error) {
      console.error(`Error loading dashboard ${section}:`, error);
      setStatus(prev => ({ ...prev, [section]: 'error' }));
    }
  }, []);

  const loadStats = useCallback(() => load('stats', async () => {
    const [figures, received] = await Promise.all([getDashboardStats(), isAdmin ? receivedYesterday() : null]);
    setStats(figures);
    setYesterday(received);
  }), [load, isAdmin]);

  const loadSchedule = useCallback(() => load('schedule', async () => {
    const [arrivalsRes, departuresRes, pendingRes] = await Promise.all([
      http.get('/api/admin/dashboard/todays-arrivals'),
      http.get('/api/admin/dashboard/todays-departures'),
      http.get('/api/admin/dashboard/pending-bookings')
    ]);
    setArrivals(arrivalsRes.data);
    setDepartures(departuresRes.data);
    setPendingBookings(pendingRes.data);
  }), [load]);

  const loadAlerts = useCallback(() => load('alerts', async () => {
    const response = await http.get('/api/admin/dashboard/alerts');
    setAlerts(response.data);
  }), [load]);

  // Figures and today's schedule: every 5 minutes, and after an arrival or a departure
  useEffect(() => {
    const refresh = () => {
      loadStats();
      loadSchedule();
    };
    const refreshAll = () => {
      refresh();
      loadBookings();
    };
    refresh();
    const interval = setInterval(refreshAll, 300000);
    const unsubscribeCheckIn = eventBus.on(EVENTS.GUEST_CHECKED_IN, refreshAll);
    const unsubscribeCheckOut = eventBus.on(EVENTS.GUEST_CHECKED_OUT, refreshAll);
    return () => {
      clearInterval(interval);
      unsubscribeCheckIn();
      unsubscribeCheckOut();
    };
  }, [loadStats, loadSchedule, loadBookings]);

  useEffect(() => {
    loadAlerts();
    const interval = setInterval(loadAlerts, 120000);
    return () => clearInterval(interval);
  }, [loadAlerts]);

  const reloadAll = () => {
    loadStats();
    loadSchedule();
    loadAlerts();
    loadBookings();
  };

  // Each button opens the existing window, which keeps the payment, room and time checks
  const openBooking = {
    checkin: (id) => navigate(`/reservations?tab=all&action=checkin&bookingId=${id}`),
    checkout: (id) => navigate(`/reservations?tab=all&action=checkout&bookingId=${id}`),
    confirm: (id) => navigate(`/reservations?tab=all&action=view&bookingId=${id}`),
    view: (id) => navigate(`/reservations?tab=all&action=view&bookingId=${id}`)
  };

  /** One booking opens at once; several open their list. */
  const openWaiting = (filter, waiting) => (waiting.length === 1
    ? openBooking.view(waiting[0].id)
    : navigate(`/reservations?tab=all&only=${filter}`));

  const taskAction = (task) => {
    if (task.type === 'room_assignment') {
      return { label: 'Attribuer', run: () => openWaiting('no-room', bookings.filter(FILTERS['no-room'].keeps)) };
    }
    if (!task.bookingId) return null;
    if (task.type === 'overdue_checkout') return { label: 'Enregistrer', run: () => openBooking.checkout(task.bookingId) };
    return { label: 'Voir', run: () => openBooking.view(task.bookingId) };
  };

  const today = todayYmdTZ('Africa/Ndjamena');
  const guests = withDelay(arrivals, bookings, today);
  const movements = movementsOf(guests, departures, alerts);
  const arrivalsLeft = guests.filter((guest) => !hasArrived(guest)).length;
  const lateArrivals = guests.filter(isLateArrival).length;
  const departuresLeft = departures.filter((guest) => !hasLeft(guest)).length;
  const lateDepartures = departures.filter((guest) => isLate(guest, alerts)).length;
  // Nothing was ever received: a zero would look like a day without guests
  const scheduleUnknown = status.schedule === 'error' && movements.length === 0;

  const known = bookingsStatus === 'ready' || bookings.length > 0;
  const balances = known
    ? balancesFrom(bookings, today, (booking) => totalOf(booking, calculateTaxes, getRoomPrice, today))
    : balancesFromAlerts(alerts);
  const tasks = tasksFrom(alerts, arrivals, departures).filter((task) => !isBalance(task));
  const todayLabel = new Date().toLocaleDateString('fr-FR', {
    timeZone: 'Africa/Ndjamena', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  const remainingText = (left, total, done) => {
    if (left > 0) return 'à enregistrer';
    return total > 0 ? done : "aujourd’hui";
  };

  // Everything appears together, so that no button moves under a finger
  if (Object.values(status).includes('loading') || bookingsStatus === 'loading' || taxesLoading) return <PageLoading />;

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Tableau de bord</h1>
          <p className="dashboard-subtitle">{todayLabel}</p>
        </div>
        <button
          type="button"
          className="day-primary-btn"
          onClick={() => navigate('/reservations?action=new')}
        >
          <MdAdd size={20} />
          Nouvelle réservation
        </button>
      </div>

      {(Object.values(status).includes('error') || bookingsStatus === 'error') && (
        <div className="dashboard-notice" role="alert">
          <MdWarning size={20} />
          <span>
            {stats
              ? "Certaines informations n’ont pas pu être mises à jour."
              : "Les chiffres de l’hôtel n’ont pas pu être chargés. Vérifiez la connexion Internet, puis réessayez."}
          </span>
          <button type="button" onClick={reloadAll}>Réessayer</button>
        </div>
      )}

      <dl className="day-strip">
        {stats && (
          <div>
            <dt>Taux d’occupation</dt>
            <dd>{stats.occupancyRate || 0} %</dd>
            <dd className="day-note">{stats.occupiedRooms || 0} chambre{stats.occupiedRooms > 1 ? 's' : ''} sur {stats.totalRooms || 0}</dd>
          </div>
        )}
        <div>
          <dt>Arrivées</dt>
          <dd>{scheduleUnknown ? '–' : arrivalsLeft}</dd>
          {!scheduleUnknown && (lateArrivals > 0
            ? <dd className="day-note day-late">{lateArrivals} en retard</dd>
            : <dd className="day-note">{remainingText(arrivalsLeft, arrivals.length, 'toutes enregistrées')}</dd>)}
        </div>
        <div>
          <dt>Départs</dt>
          <dd>{scheduleUnknown ? '–' : departuresLeft}</dd>
          {!scheduleUnknown && (lateDepartures > 0
            ? <dd className="day-note day-late">{lateDepartures} en retard</dd>
            : <dd className="day-note">{remainingText(departuresLeft, departures.length, 'tous enregistrés')}</dd>)}
        </div>
        {stats && (isAdmin ? (
          <div>
            <dt>Revenus du jour</dt>
            <dd>{formatFCFA(stats.todaysRevenue)}</dd>
            {yesterday != null && (
              <dd className="day-note">{yesterday > 0 ? `${formatFCFA(yesterday)} hier, journée entière` : 'Rien reçu hier'}</dd>
            )}
          </div>
        ) : (
          <div>
            <dt>Chambres libres</dt>
            <dd>{stats.availableRooms || 0}</dd>
            <dd className="day-note">sur {stats.totalRooms || 0}</dd>
          </div>
        ))}
      </dl>

      <div className="day-layout">
        <section className="day-panel day-movements">
          <div className="day-panel-header">
            <h2>Arrivées et départs du jour</h2>
            <button type="button" className="day-link" onClick={() => navigate('/reservations?tab=all')}>
              Toutes les réservations
            </button>
          </div>
          {scheduleUnknown ? (
            <p className="day-empty">Les arrivées et les départs n’ont pas pu être chargés.</p>
          ) : movements.length === 0 ? (
            <div className="day-quiet">
              <MdEventAvailable size={32} aria-hidden="true" />
              <strong>Aucun mouvement prévu</strong>
              <p>Les arrivées et les départs du jour apparaîtront ici.</p>
            </div>
          ) : (
            <table className="day-table">
              <thead>
                <tr>
                  <th scope="col">Client</th>
                  <th scope="col">Chambre</th>
                  <th scope="col">Mouvement</th>
                  <th scope="col">Statut</th>
                  <th scope="col"><span className="day-hidden">Action</span></th>
                </tr>
              </thead>
              <tbody>
                {movements.map(({ guest, key, movement, status: state, tone, action }) => (
                  <tr key={key} className={tone}>
                    <th scope="row">{guest.guestName || 'Nom non disponible'}</th>
                    <td>{roomLabel(guest.roomNumber)}</td>
                    <td>{movement}</td>
                    <td className="day-status">{state}</td>
                    <td className="day-action">
                      {action && (
                        <button
                          type="button"
                          className={`day-row-btn ${tone === 'late' ? 'urgent' : ''}`}
                          aria-label={`${ACTIONS[action].label} : ${guest.guestName || 'ce client'}`}
                          onClick={() => openBooking[action](guest.id)}
                        >
                          <span className="day-full">{ACTIONS[action].label}</span>
                          <span className="day-short">{ACTIONS[action].short}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <div className="day-side">
          {pendingBookings.length > 0 && (
            <section className="day-panel day-panel-body">
              <h2>Réservations à confirmer</h2>
              <p>
                {pendingBookings.length > 1
                  ? `${pendingBookings.length} clients attendent une réponse.`
                  : '1 client attend une réponse.'}
              </p>
              <button type="button" className="day-link" onClick={() => openWaiting('pending', pendingBookings)}>
                {pendingBookings.length > 1 ? 'Ouvrir la liste' : 'Voir la demande'}
              </button>
            </section>
          )}

          {tasks.length > 0 && (
            <section className="day-panel day-panel-body">
              <h2>À traiter</h2>
              <ShortList items={tasks}>
                {(task) => {
                  const action = taskAction(task);
                  return (
                    <li key={task.id} className="day-row">
                      <div className="day-row-text">
                        <strong>{alertTitle(task.title)}</strong>
                        <span>{alertMessage(task.message)}</span>
                      </div>
                      {action && (
                        <button type="button" className="day-row-btn" onClick={action.run}>{action.label}</button>
                      )}
                    </li>
                  );
                }}
              </ShortList>
            </section>
          )}

          {balances.length > 0 && (
            <section className="day-panel day-panel-body">
              <h2>Soldes à payer (FCFA)</h2>
              <ShortList items={balances}>
                {({ id, name, detail, amount }) => (
                  <li key={id}>
                    <button type="button" className="day-owed" onClick={() => openBooking.view(id)}>
                      <span>
                        <strong>{name}</strong>
                        {detail && <span>{detail}</span>}
                      </span>
                      <b>{formatNumber(amount)}</b>
                    </button>
                  </li>
                )}
              </ShortList>
            </section>
          )}

          {stats && (
            <section className="day-panel day-panel-body">
              <h2>Chambres</h2>
              <div
                className="day-rooms-bar"
                role="img"
                aria-label={`${stats.occupiedRooms || 0} chambres occupées sur ${stats.totalRooms || 0}`}
              >
                <span className="occupied" style={{ flexGrow: stats.occupiedRooms || 0 }} />
                <span className="maintenance" style={{ flexGrow: stats.maintenanceRooms || 0 }} />
                <span className="free" style={{ flexGrow: stats.availableRooms || 0 }} />
              </div>
              <ul className="day-rooms">
                <li className="occupied">Occupées <strong>{stats.occupiedRooms || 0}</strong></li>
                <li className="free">Libres <strong>{stats.availableRooms || 0}</strong></li>
                {stats.maintenanceRooms > 0 && (
                  <li className="maintenance">Hors service <strong>{stats.maintenanceRooms}</strong></li>
                )}
              </ul>
              <button type="button" className="day-link" onClick={() => navigate('/rooms')}>
                Voir les chambres
              </button>
            </section>
          )}
        </div>
      </div>

      {isAdmin && (
        <button type="button" className="day-link" onClick={() => navigate('/reports')}>
          Voir les statistiques et les revenus dans Rapports
        </button>
      )}
    </div>
  );
};

export default Dashboard;
