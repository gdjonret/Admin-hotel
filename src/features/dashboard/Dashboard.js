import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './components/dashboard-minimal.css';
import '../../components/charts/charts.css';
import '../../features/reservations/components/reservation-statistic.css';
import '../../components/charts/pro-charts.css';
import { getDashboardStats } from '../../api/dashboard';
import eventBus, { EVENTS } from '../../utils/eventBus';
import http from '../../api/http';
import { 
  MdCalendarToday, 
  MdHotel, 
  MdMeetingRoom, 
  MdPeople,
  MdTrendingUp,
  MdTrendingDown,
  MdTrendingFlat,
  MdCheckCircle,
  MdExitToApp,
  MdPayment,
  MdBuild,
  MdAdd,
  MdLogin,
  MdLogout,
  MdReport,
  MdAttachMoney,
  MdShowChart,
  MdWarning,
  MdCancel,
  MdEventBusy,
  MdNotifications,
  MdCreditCard,
  MdAssignment,
  MdStar,
  MdEventAvailable
} from 'react-icons/md';
import ReservationStatisticChart from '../../components/charts/ReservationStatisticChart';
import RoomStatsPieChart from '../../components/charts/RoomStatsPieChart';
import { useRole } from '../../hooks/useRole';
import { activityText, alertMessage, alertTitle, roomLabel, userLabel } from './dashboardText';

const Dashboard = () => {
  const navigate = useNavigate();
  const { isAdmin } = useRole();
  // null until the figures have been received: zeros would look like an empty hotel
  const [stats, setStats] = useState(null);
  const [arrivals, setArrivals] = useState([]);
  const [departures, setDepartures] = useState([]);
  const [pendingBookings, setPendingBookings] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [showAllActivity, setShowAllActivity] = useState(false);
  // Per section: 'loading' the first time, then 'ready' or 'error'
  const [status, setStatus] = useState({
    stats: 'loading', schedule: 'loading', alerts: 'loading', activity: 'loading'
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

  const loadActivity = useCallback(() => load('activity', async () => {
    const limit = showAllActivity ? 50 : 10;
    const response = await http.get(`/api/admin/dashboard/recent-activity?limit=${limit}`);
    setRecentActivity(response.data);
  }), [load, showAllActivity]);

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

  useEffect(() => {
    loadActivity();
    const interval = setInterval(loadActivity, 300000);
    return () => clearInterval(interval);
  }, [loadActivity]);

  const reloadAll = () => {
    loadStats();
    loadSchedule();
    loadAlerts();
    loadActivity();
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

  // Format timestamp to relative time (using Chad timezone)
  const formatTimeAgo = (timestamp) => {
    // Parse the timestamp from backend (already in Chad timezone with +01:00 offset)
    const alertTime = new Date(timestamp);
    
    // Get current time
    const now = new Date();
    
    // Calculate difference (both are in UTC internally, so this works correctly)
    const diffMs = now - alertTime;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours} heure${diffHours > 1 ? 's' : ''}`;
    return `Il y a ${diffDays} jour${diffDays > 1 ? 's' : ''}`;
  };

  // Get alert icon based on type
  const getAlertIcon = (type) => {
    switch (type) {
      case 'overdue_checkout':
        return <MdWarning />;
      case 'checkin_required':
        return <MdWarning />;
      case 'payment_pending':
        return <MdPayment />;
      case 'room_assignment':
        return <MdAssignment />;
      case 'maintenance':
        return <MdBuild />;
      default:
        return <MdNotifications />;
    }
  };

  // Get activity icon based on type
  const getActivityIcon = (icon) => {
    switch (icon) {
      case 'reservation':
        return <MdCheckCircle />;
      case 'checkin':
        return <MdLogin />;
      case 'checkout':
        return <MdExitToApp />;
      case 'confirmed':
        return <MdCheckCircle />;
      case 'restored':
        return <MdEventAvailable />;
      case 'cancelled':
        return <MdCancel />;
      case 'noshow':
        return <MdEventBusy />;
      default:
        return <MdCheckCircle />;
    }
  };

  // Day and time of an activity, at the hotel (Chad time)
  const formatActivityTime = (timestamp) =>
    new Date(timestamp).toLocaleString('fr-FR', {
      timeZone: 'Africa/Ndjamena',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });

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

  // Quick action handlers
  const handleNewReservation = () => {
    navigate('/reservations?action=new');
  };

  const handleQuickCheckIn = () => {
    navigate('/reservations?tab=arrivals');
  };

  const handleAlertCheckIn = (bookingId) => {
    navigate(`/reservations?tab=all&action=checkin&bookingId=${bookingId}`);
  };

  // The full check-out window asks for the departure time, the payment and a confirmation
  const handleAlertCheckOut = (bookingId) => {
    navigate(`/reservations?tab=all&action=checkout&bookingId=${bookingId}`);
  };

  const handleQuickCheckOut = () => {
    navigate('/reservations?tab=departures');
  };

  const handleReportIssue = () => {
    navigate('/helpdesk');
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
          <h1 className="dashboard-title">Tableau de Bord</h1>
          <p className="dashboard-subtitle">Bienvenue! Voici ce qui se passe aujourd'hui.</p>
        </div>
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

      {/* Quick Actions */}
      <div className="quick-actions">
        <button className="quick-action-btn primary" onClick={handleNewReservation}>
          <div className="action-icon">
            <MdAdd />
          </div>
          <span>Nouvelle Réservation</span>
        </button>
        <button className="quick-action-btn success" onClick={handleQuickCheckIn}>
          <div className="action-icon">
            <MdLogin />
          </div>
          <span>Check-in Rapide</span>
        </button>
        <button className="quick-action-btn info" onClick={handleQuickCheckOut}>
          <div className="action-icon">
            <MdLogout />
          </div>
          <span>Check-out Rapide</span>
        </button>
        <button className="quick-action-btn warning" onClick={handleReportIssue}>
          <div className="action-icon">
            <MdReport />
          </div>
          <span>Signaler un Problème</span>
        </button>
      </div>

      {/* Stats Grid */}
      {stats && (
      <div className="dashboard-stats">
        <div className="stat-card reservation-card">
          <div className="stat-card-inner">
            <div className="stat-icon">
              <MdCalendarToday />
            </div>
            <div className="stat-content">
              <h3>Réservations Totales</h3>
              <div className="stat-value-row">
                <p className="stat-number">{stats.totalReservations || 0}</p>
                {stats.newReservationsLastWeek > 0 && (
                  <span className="stat-trend positive">
                    <MdTrendingUp size={16} />
                    +{stats.newReservationsLastWeek}
                  </span>
                )}
              </div>
              <p className="stat-description">
                {stats.newReservationsLastWeek > 0 
                  ? `+${stats.newReservationsLastWeek} ces 7 derniers jours`
                  : 'Aucune nouvelle réservation ces 7 derniers jours'}
              </p>
            </div>
          </div>
        </div>
        <div className="stat-card available-card">
          <div className="stat-card-inner">
            <div className="stat-icon">
              <MdHotel />
            </div>
            <div className="stat-content">
              <h3>Chambres Disponibles</h3>
              <div className="stat-value-row">
                <p className="stat-number">{stats.availableRooms || 0}</p>
              </div>
              <p className="stat-description">
                Sur {stats.totalRooms || 0} au total
                {stats.maintenanceRooms > 0 && `, ${stats.maintenanceRooms} en maintenance`}
              </p>
            </div>
          </div>
        </div>
        <div className="stat-card occupied-card">
          <div className="stat-card-inner">
            <div className="stat-icon">
              <MdMeetingRoom />
            </div>
            <div className="stat-content">
              <h3>Chambres Occupées</h3>
              <div className="stat-value-row">
                <p className="stat-number">{stats.occupiedRooms || 0}</p>
              </div>
              <p className="stat-description">
                {stats.occupancyRate != null ? Math.round(stats.occupancyRate) : 0}% taux d'occupation
              </p>
            </div>
          </div>
        </div>
        <div className="stat-card checkin-card">
          <div className="stat-card-inner">
            <div className="stat-icon">
              <MdPeople />
            </div>
            <div className="stat-content">
              <h3>Check-ins d'Aujourd'hui</h3>
              <div className="stat-value-row">
                <p className="stat-number">{stats.todaysCheckIns || 0}</p>
                {(() => {
                  const currentHour = new Date().getHours();
                  const isLateInDay = currentHour >= 18; // After 6 PM
                  const hasMissingCheckIns = stats.todaysCheckIns < stats.expectedCheckIns;
                  return isLateInDay && hasMissingCheckIns && (
                    <span className="stat-trend warning">
                      <MdWarning size={16} />
                    </span>
                  );
                })()}
              </div>
              <p className="stat-description">{stats.expectedCheckIns || 0} attendus au total</p>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Revenue Metrics - Admin Only */}
      {stats && isAdmin && (
        <div className="revenue-metrics">
          <div className="revenue-card">
            <div className="revenue-icon">
              <MdAttachMoney />
            </div>
            <div className="revenue-content">
              <h4>Revenus d'Aujourd'hui</h4>
              <div className="revenue-amount">
                {stats.todaysRevenue != null ? formatFCFA(stats.todaysRevenue) : 'Chargement...'}
              </div>
              <div className={`revenue-change ${getTrendDisplay(stats.todaysRevenueChange).className}`}>
                {getTrendDisplay(stats.todaysRevenueChange).icon}
                <span>{getTrendDisplay(stats.todaysRevenueChange).text} vs hier</span>
              </div>
            </div>
          </div>
          <div className="revenue-card">
            <div className="revenue-icon">
              <MdShowChart />
            </div>
            <div className="revenue-content">
              <h4>Revenus Mensuels</h4>
              <div className="revenue-amount">
                {stats.monthlyRevenue != null ? formatFCFA(stats.monthlyRevenue) : 'Chargement...'}
              </div>
              <div className={`revenue-change ${getTrendDisplay(stats.monthlyRevenueChange).className}`}>
                {getTrendDisplay(stats.monthlyRevenueChange).icon}
                <span>{getTrendDisplay(stats.monthlyRevenueChange).text} vs mois dernier</span>
              </div>
            </div>
          </div>
          <div className="revenue-card">
            <div className="revenue-icon">
              <MdCreditCard />
            </div>
            <div className="revenue-content">
              <h4>Tarif Moyen par Nuit</h4>
              <div className="revenue-amount">
                {stats.avgDailyRate != null ? formatFCFA(stats.avgDailyRate) : 'Chargement...'}
              </div>
              <div className={`revenue-change ${getTrendDisplay(stats.adrChange).className}`}>
                {getTrendDisplay(stats.adrChange).icon}
                <span>{getTrendDisplay(stats.adrChange).text} vs mois dernier</span>
              </div>
            </div>
          </div>
          <div className="revenue-card">
            <div className="revenue-icon">
              <MdStar />
            </div>
            <div className="revenue-content">
              <h4 title="RevPAR : revenu moyen par chambre et par nuit, occupée ou non">Revenu par Chambre et par Nuit</h4>
              <div className="revenue-amount">
                {stats.revPAR != null ? formatFCFA(stats.revPAR) : 'Chargement...'}
              </div>
              <div className={`revenue-change ${getTrendDisplay(stats.revPARChange).className}`}>
                {getTrendDisplay(stats.revPARChange).icon}
                <span>{getTrendDisplay(stats.revPARChange).text} vs mois dernier</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="dashboard-main-grid">
        {/* Charts Section */}
        <div className="dashboard-charts">
          <div className="chart-card reservation-statistic-chart">
            <ReservationStatisticChart />
          </div>
          <div className="chart-card pie-chart">
            <RoomStatsPieChart />
          </div>
        </div>

        {/* Today's Schedule */}
        <div className="todays-schedule">
          <div className="schedule-header">
            <h2>Programme d'Aujourd'hui</h2>
            <span className="schedule-date">{new Date().toLocaleDateString('fr-FR', { timeZone: 'Africa/Ndjamena', month: 'short', day: 'numeric', year: 'numeric' })}</span>
          </div>
          
          {/* Arrivals Section */}
          <div className="schedule-section">
            <div className="schedule-section-header">
              <MdLogin className="section-icon" />
              <h3>Arrivées ({arrivals.length})</h3>
            </div>
            <div className="schedule-list">
              {status.schedule === 'loading' ? (
                <div className="schedule-loading">Chargement des arrivées...</div>
              ) : status.schedule === 'error' && arrivals.length === 0 ? (
                <div className="schedule-empty">Impossible de charger les arrivées</div>
              ) : arrivals.length === 0 ? (
                <div className="schedule-empty">Aucune arrivée prévue aujourd'hui</div>
              ) : (
                arrivals.map((arrival) => (
                  <div key={arrival.id} className="schedule-item">
                    <div className="schedule-time">
                      {arrival.checkInTime ? arrival.checkInTime.substring(0, 5) : '--:--'}
                    </div>
                    <div className="schedule-details">
                      <div className="schedule-guest">{arrival.guestName || 'Nom non disponible'}</div>
                      <div className="schedule-room">
                        {roomLabel(arrival.roomNumber)} • {arrival.nights || 0} nuit{(arrival.nights || 0) !== 1 ? 's' : ''}
                      </div>
                    </div>
                    <div className={`schedule-status ${arrival.status.toLowerCase()}`}>
                      {arrival.status === 'CHECKED_IN' ? 'Enregistré' : 
                       arrival.status === 'CONFIRMED' ? 'Confirmé' : 
                       arrival.status === 'PENDING' ? 'En attente' : arrival.status}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Departures Section */}
          <div className="schedule-section">
            <div className="schedule-section-header">
              <MdLogout className="section-icon" />
              <h3>Départs ({departures.length})</h3>
            </div>
            <div className="schedule-list">
              {status.schedule === 'loading' ? (
                <div className="schedule-loading">Chargement des départs...</div>
              ) : status.schedule === 'error' && departures.length === 0 ? (
                <div className="schedule-empty">Impossible de charger les départs</div>
              ) : departures.length === 0 ? (
                <div className="schedule-empty">Aucun départ prévu aujourd'hui</div>
              ) : (
                departures.map((departure) => (
                  <div key={departure.id} className="schedule-item">
                    <div className="schedule-time">
                      {departure.daysLate > 0
                        ? `En retard de ${departure.daysLate} j`
                        : departure.checkOutTime ? departure.checkOutTime.substring(0, 5) : '--:--'}
                    </div>
                    <div className="schedule-details">
                      <div className="schedule-guest">{departure.guestName || 'Nom non disponible'}</div>
                      <div className="schedule-room">{roomLabel(departure.roomNumber)}</div>
                    </div>
                    <div className={`schedule-status ${departure.status.toLowerCase()}`}>
                      {departure.status === 'CHECKED_OUT' ? 'Départ effectué' : 
                       departure.status === 'CHECKED_IN' ? 'En chambre' : departure.status}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pending Bookings Section */}
          <div className="schedule-section">
            <div className="schedule-section-header">
              <MdAssignment className="section-icon" />
              <h3>Réservations en Attente ({pendingBookings.length})</h3>
            </div>
            <div className="schedule-list">
              {status.schedule === 'loading' ? (
                <div className="schedule-loading">Chargement des réservations en attente...</div>
              ) : status.schedule === 'error' && pendingBookings.length === 0 ? (
                <div className="schedule-empty">Impossible de charger les réservations</div>
              ) : pendingBookings.length === 0 ? (
                <div className="schedule-empty">Aucune réservation en attente</div>
              ) : (
                pendingBookings.map((booking) => (
                  <div key={booking.id} className="schedule-item">
                    <div className="schedule-time">
                      {booking.daysUntilCheckIn === 0 ? 'Aujourd\'hui' : 
                       booking.daysUntilCheckIn === 1 ? 'Demain' : 
                       booking.daysUntilCheckIn < 0 ? 'En retard' :
                       `${booking.daysUntilCheckIn} jours`}
                    </div>
                    <div className="schedule-details">
                      <div className="schedule-guest">{booking.guestName || 'Nom non disponible'}</div>
                      <div className="schedule-room">
                        {roomLabel(booking.roomNumber)} • {booking.nights || 0} nuit{(booking.nights || 0) !== 1 ? 's' : ''}
                        {booking.needsRoomAssignment && <span className="needs-assignment"> • Besoin de chambre</span>}
                      </div>
                    </div>
                    <div className="schedule-status pending">
                      En attente
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Alerts & Notifications */}
        <div className="alerts-panel">
          <div className="alerts-header">
            <h2>Alertes & Notifications</h2>
            {alerts.length > 0 && (
              <span className="alerts-count">{alerts.length}</span>
            )}
          </div>
          <div className="alerts-list">
            {status.alerts === 'loading' ? (
              <div className="alerts-loading">Chargement des alertes...</div>
            ) : status.alerts === 'error' && alerts.length === 0 ? (
              <div className="alerts-empty"><p>Impossible de charger les alertes</p></div>
            ) : alerts.length === 0 ? (
              <div className="alerts-empty">
                <MdCheckCircle size={48} style={{ color: '#10B981', marginBottom: '1rem' }} />
                <p>Aucune alerte pour le moment</p>
              </div>
            ) : (
              alerts.map((alert) => (
                <div key={alert.id} className={`alert-item priority-${alert.priority}`}>
                  <div className="alert-icon">
                    {getAlertIcon(alert.type)}
                  </div>
                  <div className="alert-content">
                    <div className="alert-title">{alertTitle(alert.title)}</div>
                    <div className="alert-message">{alertMessage(alert.message)}</div>
                    <div className="alert-time">{formatTimeAgo(alert.timestamp)}</div>
                  </div>
                  {alert.type === 'overdue_checkout' && alert.bookingId && (
                    <button
                      className="alert-action-btn"
                      onClick={() => handleAlertCheckOut(alert.bookingId)}
                      title="Enregistrer le départ du client"
                    >
                      <MdLogout size={16} />
                      <span>Check-out</span>
                    </button>
                  )}
                  {alert.type === 'checkin_required' && alert.bookingId && (
                    <button
                      className="alert-action-btn"
                      onClick={() => handleAlertCheckIn(alert.bookingId)}
                      title="Enregistrer l'arrivée du client"
                    >
                      <MdLogin size={16} />
                      <span>Check-in</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="recent-activity">
        <div className="activity-header">
          <h2>Activité Récente</h2>
          <button 
            className="view-all-btn"
            onClick={() => setShowAllActivity(!showAllActivity)}
          >
            {showAllActivity ? 'Voir Moins' : 'Voir Tout'}
          </button>
        </div>
        <div className="activity-list">
          {status.activity === 'loading' ? (
            <div className="activity-loading">Chargement de l'activité...</div>
          ) : status.activity === 'error' && recentActivity.length === 0 ? (
            <div className="activity-empty"><p>Impossible de charger l'activité</p></div>
          ) : recentActivity.length === 0 ? (
            <div className="activity-empty">
              <p>Aucune activité récente à afficher</p>
              <span style={{ fontSize: '0.875rem', color: '#9ca3af', marginTop: '8px' }}>Les dernières actions apparaîtront ici</span>
            </div>
          ) : (
            recentActivity.map((activity) => (
              <div key={activity.id} className="activity-item">
                <div className={`activity-icon ${activity.icon}-icon`}>
                  {getActivityIcon(activity.icon)}
                </div>
                <div className="activity-content">
                  <p className="activity-desc">
                    {activityText(activity.description)}
                  </p>
                  <div className="activity-meta">
                    <span className="activity-time">
                      {activity.timestamp ? formatActivityTime(activity.timestamp) : 'Date inconnue'}
                    </span>
                    <span className="activity-user">par {userLabel(activity.user)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
