// The bell at the top: arrivals, departures, new bookings, payments.
import React, { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdNotifications, MdClose } from 'react-icons/md';
import http from '../api/http';
import useRefresh from '../hooks/useRefresh';
import { withApostrophes } from '../lib/formatters';
import { toast } from '../utils/toast';
import useMenu from './useMenu';

const TIME_TO_UNDO = 5000;

const NotificationCenter = () => {
  const [notifications, setNotifications] = useState([]);
  const removing = useRef(new Map()); // hidden, and deleted once it is too late to undo
  const { open, setOpen, ref } = useMenu();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const response = await http.get('/api/admin/notifications');
      setNotifications(response.data.filter((item) => !removing.current.has(item.id)));
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useRefresh(fetchNotifications, 60000);
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  // Mark notification as read
  const markAsRead = async (id) => {
    try {
      await http.put(`/api/admin/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, isRead: true } : n)
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const openNotification = ({ id, isRead, bookingId }) => {
    if (!isRead) markAsRead(id);
    if (!bookingId) return;
    setOpen(false);
    navigate(`/reservations?tab=all&action=view&bookingId=${bookingId}`);
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      await http.put(`/api/admin/notifications/read-all`);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  /** Hides the notification at once, and leaves a few seconds to bring it back. */
  const deleteNotification = (id) => {
    const timer = setTimeout(async () => {
      try {
        await http.delete(`/api/admin/notifications/${id}`);
      } catch (error) {
        console.error('Error deleting notification:', error);
      }
      removing.current.delete(id);
      fetchNotifications();
    }, TIME_TO_UNDO);
    removing.current.set(id, timer);
    setNotifications((before) => before.filter((item) => item.id !== id));
    toast.success(({ closeToast }) => (
      <span className="toast-undo">
        Notification supprimée.
        <button type="button" onClick={() => {
          clearTimeout(removing.current.get(id));
          removing.current.delete(id);
          fetchNotifications();
          closeToast();
        }}>Annuler</button>
      </span>
    ), { autoClose: TIME_TO_UNDO - 500, pauseOnHover: false, pauseOnFocusLoss: false, closeOnClick: false });
  };

  // Format time ago
  const timeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'À l’instant';
    if (seconds < 3600) return `Il y a ${Math.floor(seconds / 60)} min`;
    if (seconds < 86400) return `Il y a ${Math.floor(seconds / 3600)} h`;
    if (seconds < 604800) return `Il y a ${Math.floor(seconds / 86400)} j`;
    return date.toLocaleDateString('fr-FR');
  };

  return (
    <div className="nv-bell" ref={ref}>
      <button type="button" className="nv-icon" aria-expanded={open}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} non lue${unreadCount > 1 ? 's' : ''}` : 'Notifications'}
        onClick={() => setOpen(!open)}>
        <MdNotifications size={24} />
        {unreadCount > 0 && <span className="nv-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>

      {open && (
        <section className="nv-panel nv-news" aria-label="Notifications">
          <header>
            <h2>Notifications</h2>
            {unreadCount > 0 && <button type="button" onClick={markAllAsRead}>Tout marquer comme lu</button>}
          </header>
          {notifications.length === 0 && <p className="nv-empty">{loading ? 'Chargement…' : 'Aucune notification'}</p>}
          <ul>
            {notifications.map(({ id, isRead, title, message, createdAt, bookingId }) => (
              <li key={id}>
                <button type="button" className={`nv-new ${isRead ? '' : 'nv-unread'}`} aria-disabled={(isRead && !bookingId) || undefined}
                  title={bookingId ? 'Voir la réservation' : undefined} onClick={() => openNotification({ id, isRead, bookingId })}>
                  <strong>{withApostrophes(title)}</strong>
                  <span>{timeAgo(createdAt)}</span>
                  <span>{withApostrophes(message)}</span>
                </button>
                <button type="button" className="nv-icon nv-remove" aria-label={`Supprimer : ${title}`} onClick={() => deleteNotification(id)}>
                  <MdClose size={18} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default NotificationCenter;
