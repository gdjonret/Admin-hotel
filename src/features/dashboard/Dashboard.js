import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './components/dashboard-minimal.css';
// Not used here: the reports page and the room windows rely on these being loaded
import '../../components/charts/charts.css';
import '../../features/reservations/components/reservation-statistic.css';
import { getDashboardStats } from '../../api/dashboard';
import eventBus, { EVENTS } from '../../utils/eventBus';
import http from '../../api/http';
import {
  MdTrendingUp,
  MdTrendingDown,
  MdTrendingFlat,
  MdAdd,
  MdEventAvailable,
  MdWarning
} from 'react-icons/md';
import { useRole } from '../../hooks/useRole';
import { alertMessage, alertTitle, roomLabel } from './dashboardText';
import { hasArrived, hasLeft, isLate, movementsOf, tasksFrom } from './todaysWork';

const TASKS_SHOWN = 4;

const Dashboard = () => {
  const navigate = useNavigate();
  const { isAdmin } = useRole();
  // null until the figures have been received: zeros would look like an empty hotel
  const [stats, setStats] = useState(null);
  const [arrivals, setArrivals] = useState([]);
  const [departures, setDepartures] = useState([]);
  const [pendingBookings, setPendingBookings] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [showAllTasks, setShowAllTasks] = useState(false);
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
    setStats(await getDashboardStats());
  }), [load]);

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
    refresh();
    const interval = setInterval(refresh, 300000);
    const unsubscribeCheckIn = eventBus.on(EVENTS.GUEST_CHECKED_IN, refresh);
    const unsubscribeCheckOut = eventBus.on(EVENTS.GUEST_CHECKED_OUT, refresh);
    return () => {
      clearInterval(interval);
      unsubscribeCheckIn();
      unsubscribeCheckOut();
    };
  }, [loadStats, loadSchedule]);

  useEffect(() => {
    loadAlerts();
    const interval = setInterval(loadAlerts, 120000);
    return () => clearInterval(interval);
  }, [loadAlerts]);

  const reloadAll = () => {
    loadStats();
    loadSchedule();
    loadAlerts();
  };

  // Format FCFA currency
  const formatFCFA = (amount) => {
    if (amount == null) return '0 FCFA';
    if (amount < 0) {
      console.warn('Negative revenue detected:', amount);
      return '0 FCFA';
    }
    return new Intl.NumberFormat('fr-FR', {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount) + ' FCFA';
  };

  // Get trend icon and class
  const getTrendDisplay = (change) => {
    if (change == null) {
      return { icon: null, className: 'neutral', text: 'N/A' };
    }
    if (change > 0) {
      return { icon: <MdTrendingUp size={14} />, className: 'positive', text: `+${change}%` };
    } else if (change < 0) {
      return { icon: <MdTrendingDown size={14} />, className: 'negative', text: `${change}%` };
    }
    // Exactly 0 - stable
    return { icon: <MdTrendingFlat size={14} />, className: 'neutral', text: '0% (stable)' };
  };

  // Each button opens the existing window, which keeps the payment, room and time checks
  const openBooking = {
    checkin: (id) => navigate(`/reservations?tab=all&action=checkin&bookingId=${id}`),
    checkout: (id) => navigate(`/reservations?tab=all&action=checkout&bookingId=${id}`),
    confirm: (id) => navigate(`/reservations?tab=Pending&action=view&bookingId=${id}`),
    view: (id) => navigate(`/reservations?tab=all&action=view&bookingId=${id}`)
  };
  const ACTION_LABELS = { checkin: 'Check-in', checkout: 'Check-out', confirm: 'Confirmer' };

  const taskAction = (task) => {
    if (task.type === 'room_assignment') {
      return { label: 'Attribuer', run: () => navigate('/reservations?tab=arrivals') };
    }
    if (!task.bookingId) return null;
    if (task.type === 'checkin_required') return { label: 'Voir', run: () => openBooking.view(task.bookingId) };
    if (task.type === 'overdue_checkout') return { label: 'Check-out', run: () => openBooking.checkout(task.bookingId) };
    return { label: 'Voir', run: () => openBooking.view(task.bookingId) };
  };

  const movements = movementsOf(arrivals, departures, alerts);
  const arrivalsLeft = arrivals.filter((guest) => !hasArrived(guest)).length;
  const departuresLeft = departures.filter((guest) => !hasLeft(guest)).length;
  const lateDepartures = departures.filter((guest) => isLate(guest, alerts)).length;
  // Nothing was ever received: a zero would look like a day without guests
  const scheduleUnknown = status.schedule === 'loading'
    || (status.schedule === 'error' && movements.length === 0);

  const tasks = tasksFrom(alerts, arrivals, departures);
  const visibleTasks = showAllTasks ? tasks : tasks.slice(0, TASKS_SHOWN);
  const todayLabel = new Date().toLocaleDateString('fr-FR', {
    timeZone: 'Africa/Ndjamena', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  const renderTrend = (change, period) => {
    const trend = getTrendDisplay(change);
    return (
      <span className={`day-trend ${trend.className}`}>
        {trend.icon} {trend.text} par rapport {period}
      </span>
    );
  };

  const remainingText = (left, total, done) => {
    if (left > 0) return 'à enregistrer';
    return total > 0 ? done : "aujourd'hui";
  };

  if (status.stats === 'loading') {
    return (
      <div className="dashboard-container">
        <div className="loading-spinner">Chargement du tableau de bord...</div>
      </div>
    );
  }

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

      {Object.values(status).includes('error') && (
        <div className="dashboard-notice" role="alert">
          <MdWarning size={20} />
          <span>
            {stats
              ? "Certaines informations n'ont pas pu être mises à jour."
              : "Impossible de charger les chiffres de l'hôtel. Vérifiez la connexion internet."}
          </span>
          <button type="button" onClick={reloadAll}>Réessayer</button>
        </div>
      )}

      <dl className="day-strip">
        {stats && (
          <div>
            <dt>Taux d'occupation</dt>
            <dd>{stats.occupancyRate || 0} %</dd>
            <span>{stats.occupiedRooms || 0} chambre{stats.occupiedRooms > 1 ? 's' : ''} sur {stats.totalRooms || 0}</span>
          </div>
        )}
        <div>
          <dt>Arrivées</dt>
          <dd>{scheduleUnknown ? '–' : arrivalsLeft}</dd>
          {!scheduleUnknown && (
            <span>{remainingText(arrivalsLeft, arrivals.length, 'toutes enregistrées')}</span>
          )}
        </div>
        <div>
          <dt>Départs</dt>
          <dd>{scheduleUnknown ? '–' : departuresLeft}</dd>
          {!scheduleUnknown && (lateDepartures > 0
            ? <span className="day-late">{lateDepartures} en retard</span>
            : <span>{remainingText(departuresLeft, departures.length, 'tous enregistrés')}</span>)}
        </div>
        {stats && (isAdmin ? (
          <div>
            <dt>Revenus du jour</dt>
            <dd>{formatFCFA(stats.todaysRevenue)}</dd>
            {renderTrend(stats.todaysRevenueChange, 'à hier')}
          </div>
        ) : (
          <div>
            <dt>Réservations totales</dt>
            <dd>{stats.totalReservations || 0}</dd>
            <span>{stats.newReservationsLastWeek || 0} ces 7 derniers jours</span>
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
          {status.schedule === 'loading' ? (
            <p className="day-empty">Chargement...</p>
          ) : scheduleUnknown ? (
            <p className="day-empty">Impossible de charger les arrivées et les départs</p>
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
                  <th scope="col">Action</th>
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
                          aria-label={`${ACTION_LABELS[action]} : ${guest.guestName || 'ce client'}`}
                          onClick={() => openBooking[action](guest.id)}
                        >
                          {ACTION_LABELS[action]}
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
              <button type="button" className="day-link" onClick={() => navigate('/reservations?tab=Pending')}>
                Ouvrir la liste
              </button>
            </section>
          )}

          {tasks.length > 0 && (
            <section className="day-panel day-panel-body">
              <h2>À traiter</h2>
              <ul className="day-list">
                {visibleTasks.map((task) => {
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
                })}
              </ul>
              {tasks.length > TASKS_SHOWN && (
                <button
                  type="button"
                  className="day-link"
                  aria-expanded={showAllTasks}
                  onClick={() => setShowAllTasks(!showAllTasks)}
                >
                  {showAllTasks ? 'Voir moins' : `Voir tout (${tasks.length - TASKS_SHOWN} de plus)`}
                </button>
              )}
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
                  <li className="maintenance">En maintenance <strong>{stats.maintenanceRooms}</strong></li>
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
