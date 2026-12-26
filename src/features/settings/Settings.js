import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MdAdd, MdClose } from 'react-icons/md';
import '../reservations/bookings.css';
import './settings.css';
import { changeAccess, changePassword, createUser, fetchUsers, updateUser } from '../../api/users';
import { QuestionWindow } from '../../components/forms/FormWindow';
import { useAuth } from '../../context/AuthContext';
import { GOOD, QUIET } from '../../lib/statusColors';
import { toast } from '../../utils/toast';
import { reasonOf } from '../reservations/bookings';
import AccountForm, { PasswordWindow } from './AccountForm';
import { lastLoginText, nameOf, roleOf } from './accounts';

export default function Settings() {
  const { user, updateMe } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [selectedId, setSelectedId] = useState(null);
  const [openWindow, setOpenWindow] = useState(null); // 'add', 'edit', 'password' or 'block'
  const [busy, setBusy] = useState(false);
  const panelTitle = useRef(null);
  const lastRow = useRef(null);

  const isMe = (account) => account.id === user?.id;

  const load = useCallback(async () => {
    try {
      const data = await fetchUsers();
      // The open accounts first
      setAccounts(data.sort((a, b) => Number(b.active) - Number(a.active) || nameOf(a).localeCompare(nameOf(b), 'fr')));
      setStatus('ready');
    } catch (error) {
      setStatus('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const selected = accounts.find((account) => account.id === selectedId);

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

  // The windows show a refusal themselves, so these let it through
  const save = async ({ password, ...values }) => {
    const account = openWindow === 'edit' ? selected : null;
    const saved = await (account ? updateUser(account.id, values) : createUser({ ...values, password }));
    if (isMe(saved)) updateMe({ username: saved.username, email: saved.email, firstName: saved.firstName, lastName: saved.lastName });
    toast.success(account ? `Le compte de ${nameOf(saved)} est modifié.` : `${nameOf(saved)} peut maintenant se connecter.`);
    setOpenWindow(null);
    await load();
    setSelectedId(saved.id);
  };

  const savePassword = async (password) => {
    await changePassword(selected.id, password);
    toast.success(`Le mot de passe de ${nameOf(selected)} est changé.`);
    setOpenWindow(null);
  };

  const setAccess = async (open) => {
    setOpenWindow(null);
    setBusy(true);
    try {
      await changeAccess(selected.id, open);
      toast.success(open ? `${nameOf(selected)} peut de nouveau se connecter.` : `L’accès de ${nameOf(selected)} est bloqué.`);
    } catch (error) {
      toast.error(reasonOf(error, "L’accès n’a pas pu être changé. Veuillez réessayer."));
    }
    await load();
    setBusy(false);
  };

  const list = () => {
    if (status === 'error' && accounts.length === 0) {
      return (
        <div className="bk-message" role="alert">
          <p>Les comptes n’ont pas pu être chargés. Vérifiez la connexion Internet, puis réessayez.</p>
          <button type="button" className="bk-secondary" onClick={load}>Réessayer</button>
        </div>
      );
    }
    if (status === 'loading') return <p className="bk-message" role="status">Chargement des comptes…</p>;
    return (
      <>
        <div className="bk-row bk-head" aria-hidden="true">
          <span>Nom</span><span>Nom d’utilisateur</span><span>Rôle</span><span>Dernière connexion</span>
        </div>
        <ul>
          {accounts.map((account) => (
            <li key={account.id}>
              <button
                type="button"
                className={`bk-row${account.id === selectedId ? ' bk-selected' : ''}`}
                aria-expanded={account.id === selectedId}
                onClick={(event) => { lastRow.current = event.currentTarget; setSelectedId(account.id); }}
              >
                <span className="bk-name">{nameOf(account)}{isMe(account) && ' (vous)'}</span>
                <span className="ac-username">{account.username}</span>
                <span className="ac-role" style={{ '--dot': account.active ? GOOD : QUIET }}>
                  {account.active ? roleOf(account) : 'Accès bloqué'}
                </span>
                <span className="ac-last">{lastLoginText(account.lastLogin)}</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  };

  return (
    <div className="bk-page">
      <header className="bk-header">
        <div>
          <h1>Paramètres</h1>
          <p>Les personnes qui peuvent se connecter à cette administration</p>
        </div>
        <button type="button" className="bk-new" onClick={() => setOpenWindow('add')}>
          <MdAdd size={20} aria-hidden="true" /> Ajouter un compte
        </button>
      </header>

      <section className={`bk-box ac-box${selected ? ' bk-with-panel' : ''}`} aria-label="Liste des comptes">
        <div className="bk-list">{list()}</div>
        {selected && (
          <section className="bk-panel" aria-label={`Compte de ${nameOf(selected)}`}>
            <button type="button" className="bk-close" aria-label="Fermer les détails" onClick={closePanel}>
              <MdClose size={22} />
            </button>
            <h2 ref={panelTitle} tabIndex={-1}>{nameOf(selected)}</h2>
            <p className="bk-home">{selected.email}</p>
            <dl>
              <dt>Accès</dt>
              <dd className="bk-state bk-strong" style={{ '--dot': selected.active ? GOOD : QUIET }}>{selected.active ? 'Ouvert' : 'Bloqué'}</dd>
              <dt>Nom d’utilisateur</dt><dd>{selected.username}</dd>
              <dt>Rôle</dt><dd>{roleOf(selected)}</dd>
              <dt>Dernière connexion</dt><dd>{lastLoginText(selected.lastLogin)}</dd>
            </dl>
            <button type="button" className="bk-primary" disabled={busy} onClick={() => setOpenWindow('edit')}>Modifier</button>
            <div className="bk-links">
              <button type="button" disabled={busy} onClick={() => setOpenWindow('password')}>Changer le mot de passe</button>
              {!isMe(selected) && (selected.active
                ? <button type="button" className="bk-danger" disabled={busy} onClick={() => setOpenWindow('block')}>Bloquer l’accès</button>
                : <button type="button" disabled={busy} onClick={() => setAccess(true)}>Rouvrir l’accès</button>)}
            </div>
          </section>
        )}
      </section>

      {openWindow === 'add' && <AccountForm onSave={save} onClose={() => setOpenWindow(null)} />}
      {openWindow === 'edit' && selected && (
        <AccountForm account={selected} isMe={isMe(selected)} onSave={save} onClose={() => setOpenWindow(null)} />
      )}
      {openWindow === 'password' && selected && (
        <PasswordWindow account={selected} onSave={savePassword} onClose={() => setOpenWindow(null)} />
      )}
      {openWindow === 'block' && selected && (
        <QuestionWindow danger title={`Bloquer l’accès de ${nameOf(selected)} ?`} confirmText="Bloquer l’accès"
          onConfirm={() => setAccess(false)} onCancel={() => setOpenWindow(null)}>
          <p>Cette personne sera déconnectée et ne pourra plus se connecter. Vous pourrez rouvrir son accès quand vous voulez.</p>
        </QuestionWindow>
      )}
    </div>
  );
}
