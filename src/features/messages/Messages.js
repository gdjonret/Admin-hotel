import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdSearch } from 'react-icons/md';
import '../reservations/bookings.css';
import './Messages.css';
import { fetchGuests } from '../../api/guests';
import { deleteMessage, fetchMessages, markAsRead } from '../../api/messages';
import { QuestionWindow } from '../../components/forms/FormWindow';
import { useMessagesContext } from '../../context/MessagesContext';
import { useRole } from '../../hooks/useRole';
import { toast } from '../../utils/toast';
import { reasonOf } from '../reservations/bookings';
import { excerpt, gmailUrl, longDate, matches, shortDate, toMessage } from './messageText';

export default function Messages() {
  const { isAdmin } = useRole();
  const { unreadCount, refreshUnreadCount } = useMessagesContext();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('loading');
  const [guests, setGuests] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const title = useRef(null);
  const lastRow = useRef(null);

  const load = useCallback(async () => {
    try {
      setMessages((await fetchMessages()).map(toMessage));
      setStatus('ready');
    } catch (error) {
      setStatus('error');
    }
  }, []);

  // The menu counts the unread messages every few seconds: a change means the list has changed too
  useEffect(() => { load(); }, [load, unreadCount]);

  // Only to say whether the sender is already a client
  useEffect(() => { fetchGuests().then(setGuests).catch(() => {}); }, []);

  const searching = search.trim() !== '';
  const rows = searching ? messages.filter((message) => matches(message, search)) : messages;
  const selected = messages.find((message) => message.id === selectedId);
  const guest = selected && guests.find(({ email }) => email?.toLowerCase() === selected.email.toLowerCase());

  useEffect(() => {
    if (selectedId == null) return;
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView?.({ block: 'nearest' });
  }, [selectedId]);

  const open = (message) => {
    setSelectedId(message.id);
    if (message.isRead) return;
    // Once the server has kept it, the message and the number in the menu show it as read
    markAsRead(message.id)
      .then(() => {
        setMessages((before) => before.map((item) => (item.id === message.id ? { ...item, isRead: true } : item)));
        refreshUnreadCount();
      })
      .catch(() => {});
  };

  const close = () => {
    setSelectedId(null);
    lastRow.current?.focus();
  };

  const remove = async () => {
    setAsking(false);
    setBusy(true);
    try {
      await deleteMessage(selected.id);
      toast.success('Le message est supprimé.');
      setSelectedId(null);
    } catch (error) {
      toast.error(reasonOf(error, "Le message n'a pas pu être supprimé. Veuillez réessayer."));
    }
    await load();
    refreshUnreadCount();
    setBusy(false);
  };

  const list = () => {
    if (status === 'error' && messages.length === 0) {
      return (
        <div className="bk-message" role="alert">
          <p>Les messages n'ont pas pu être chargés. Vérifiez la connexion Internet, puis réessayez.</p>
          <button type="button" className="bk-secondary" onClick={load}>Réessayer</button>
        </div>
      );
    }
    if (status === 'loading') return <p className="bk-message" role="status">Chargement des messages…</p>;
    if (rows.length === 0) {
      return <p className="bk-message">{searching ? `Aucun message ne correspond à « ${search.trim()} ».` : 'Aucun message.'}</p>;
    }
    return (
      <ul>
        {rows.map((message) => (
          <li key={message.id}>
            <button
              type="button"
              className={[message.id === selectedId && 'bk-selected', !message.isRead && 'ms-new'].filter(Boolean).join(' ')}
              aria-expanded={message.id === selectedId}
              onClick={(event) => { lastRow.current = event.currentTarget; open(message); }}
            >
              <span className="ms-top">
                <b>{message.name}{!message.isRead && <span className="ms-hidden"> (non lu)</span>}</b>
                <time dateTime={message.createdAt}>{shortDate(message.createdAt)}</time>
              </span>
              <span className="ms-line">{message.subject}</span>
              <span className="ms-line ms-excerpt">{excerpt(message.text)}</span>
            </button>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="bk-page">
      <header className="bk-header ms-header">
        <div>
          <h1>Messagerie</h1>
          <p>Messages envoyés depuis la page Contact du site</p>
        </div>
        <label className="bk-search">
          <MdSearch size={20} aria-hidden="true" />
          <input type="search" aria-label="Rechercher un message" placeholder="Nom, sujet, texte…" value={search}
            onChange={(event) => { setSearch(event.target.value); setSelectedId(null); }} />
        </label>
      </header>

      <section className="bk-box" aria-label="Messages">
        <div className={`ms-panes${selected ? ' ms-open' : ''}`}>
          <div className="ms-list">{list()}</div>
          <article className="ms-read">
            {selected ? (
              <>
                <button type="button" className="ms-back" onClick={close}>Retour aux messages</button>
                <h2 ref={title} tabIndex={-1}>{selected.subject}</h2>
                <p className="ms-sender"><b>{selected.name}</b> <span>{selected.email}</span></p>
                <p className="bk-home">Reçu le {longDate(selected.createdAt)}</p>
                {guest && (
                  <p className="ms-known">
                    Déjà client.{' '}
                    <button type="button" onClick={() => navigate('/guests', { state: { guestId: guest.id } })}>Voir le client</button>
                  </p>
                )}
                <div className="ms-text">{selected.text}</div>
                <div className="ms-actions">
                  <a className="bk-primary" href={gmailUrl(selected)} target="_blank" rel="noopener noreferrer">Répondre par e-mail</a>
                  {isAdmin && <button type="button" className="ms-delete" disabled={busy} onClick={() => setAsking(true)}>Supprimer</button>}
                </div>
              </>
            ) : rows.length > 0 && <p className="ms-none">Choisissez un message pour le lire.</p>}
          </article>
        </div>
      </section>

      {asking && selected && (
        <QuestionWindow danger title="Supprimer ce message ?" confirmText="Supprimer" onCancel={() => setAsking(false)}
          onConfirm={remove}>
          <p>Le message de {selected.name} sera supprimé définitivement.</p>
        </QuestionWindow>
      )}
    </div>
  );
}
