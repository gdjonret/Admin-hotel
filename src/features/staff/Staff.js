import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MdAdd } from 'react-icons/md';
import '../reservations/bookings.css';
import './staff.css';
import { createStaff, deleteStaff, fetchStaff, updateStaff } from '../../api/staff';
import { NothingFound, SearchField } from '../../components/Search';
import Tabs from '../../components/Tabs';
import { QuestionWindow } from '../../components/forms/FormWindow';
import { formatPhone } from '../../lib/formatters';
import { toast } from '../../utils/toast';
import { reasonOf } from '../reservations/bookings';
import StaffForm from './StaffForm';
import StaffPanel from './StaffPanel';
import { GONE, TEAM, byName, listOf, matches, nameOf, statusOf } from './staffList';

const EMPTY = {
  [TEAM]: "Personne dans l’équipe pour l’instant.",
  [GONE]: "Personne n’a quitté l’hôtel."
};

export default function Staff() {
  const [people, setPeople] = useState([]);
  const [status, setStatus] = useState('loading');
  const [tab, setTab] = useState(TEAM);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [openWindow, setOpenWindow] = useState(null); // 'add', 'edit' or 'delete'
  const [busy, setBusy] = useState(false);
  const panelTitle = useRef(null);
  const lastRow = useRef(null);

  const load = useCallback(async () => {
    try {
      setPeople((await fetchStaff()).sort(byName));
      setStatus('ready');
    } catch (error) {
      setStatus('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const searching = search.trim() !== '';
  const rows = people.filter((person) => (searching ? matches(person, search) : listOf(person) === tab));
  const selected = people.find((person) => person.id === selectedId);
  const count = (name) => people.filter((person) => listOf(person) === name).length;
  const positions = [...new Set(people.map((person) => person.position).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));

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

  // The window shows a refusal itself, so this lets it through
  const save = async (values) => {
    const person = openWindow === 'edit' ? selected : null;
    const saved = await (person ? updateStaff(person.id, values) : createStaff(values));
    toast.success(person ? `La fiche de ${nameOf(saved)} est modifiée.` : `${nameOf(saved)} est dans l’équipe.`);
    setOpenWindow(null);
    await load();
    // Stay with the person, who may have changed list
    setTab(listOf(saved));
    setSearch('');
    setSelectedId(saved.id);
  };

  const remove = async () => {
    setOpenWindow(null);
    setBusy(true);
    try {
      await deleteStaff(selected.id);
      toast.success(`La fiche de ${nameOf(selected)} est supprimée.`);
      setSelectedId(null);
    } catch (error) {
      toast.error(reasonOf(error, "La fiche n’a pas pu être supprimée. Veuillez réessayer."));
    }
    await load();
    setBusy(false);
  };

  const lookFor = (text) => {
    setSearch(text);
    setSelectedId(null);
  };

  const list = () => {
    if (status === 'error' && people.length === 0) {
      return (
        <div className="bk-message" role="alert">
          <p>Le personnel n’a pas pu être chargé. Vérifiez la connexion Internet, puis réessayez.</p>
          <button type="button" className="bk-secondary" onClick={load}>Réessayer</button>
        </div>
      );
    }
    if (status === 'loading') return <p className="bk-message" role="status">Chargement du personnel…</p>;
    if (rows.length === 0) {
      if (searching) return <NothingFound onClear={() => lookFor('')}>Personne ne correspond à « {search.trim()} ».</NothingFound>;
      return <p className="bk-message">{EMPTY[tab]}</p>;
    }
    return (
      <>
        <div className="bk-row bk-head" aria-hidden="true">
          <span>Nom</span><span>Poste</span><span>Téléphone</span><span>Statut</span>
        </div>
        <ul>
          {rows.map((person) => {
            const { label, color } = statusOf(person);
            return (
              <li key={person.id}>
                <button
                  type="button"
                  className={`bk-row${person.id === selectedId ? ' bk-selected' : ''}`}
                  aria-expanded={person.id === selectedId}
                  onClick={(event) => { lastRow.current = event.currentTarget; setSelectedId(person.id); }}
                >
                  <span className="bk-name">{nameOf(person)}</span>
                  <span className="st-job">{person.position}</span>
                  <span className="st-phone">{formatPhone(person.phone)}</span>
                  <span className="st-state" style={{ '--dot': color }}>{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </>
    );
  };

  const team = count(TEAM);

  return (
    <div className="bk-page">
      <header className="bk-header">
        <div>
          <h1>Personnel</h1>
          {status === 'ready' && <p>{team} personne{team > 1 ? 's' : ''} dans l’équipe</p>}
        </div>
        <button type="button" className="bk-new" onClick={() => setOpenWindow('add')}>
          <MdAdd size={20} aria-hidden="true" /> Ajouter un employé
        </button>
      </header>

      <div className="bk-tools">
        <Tabs label="Listes du personnel">
          {[TEAM, GONE].map((name) => {
            const active = !searching && name === tab;
            return (
              <button key={name} type="button" className={active ? 'bk-active' : ''} aria-current={active ? 'true' : undefined}
                onClick={() => { setTab(name); setSearch(''); setSelectedId(null); }}>
                {name}{status === 'ready' && <span className="st-count"> {count(name)}</span>}
              </button>
            );
          })}
        </Tabs>
        <SearchField label="Rechercher un employé" placeholder="Nom, poste, téléphone…" value={search} onChange={lookFor} />
      </div>

      <section className={`bk-box st-box${selected ? ' bk-with-panel' : ''}`} aria-label="Liste du personnel">
        <div className="bk-list">{list()}</div>
        {selected && (
          <StaffPanel person={selected} busy={busy} titleRef={panelTitle} onClose={closePanel}
            onEdit={() => setOpenWindow('edit')} onDelete={() => setOpenWindow('delete')} />
        )}
      </section>

      {openWindow === 'add' && <StaffForm positions={positions} onSave={save} onClose={() => setOpenWindow(null)} />}
      {openWindow === 'edit' && selected && (
        <StaffForm person={selected} positions={positions} onSave={save} onClose={() => setOpenWindow(null)} />
      )}
      {openWindow === 'delete' && selected && (
        <QuestionWindow danger title={`Supprimer ${nameOf(selected)} ?`} confirmText="Supprimer"
          onConfirm={remove} onCancel={() => setOpenWindow(null)}>
          <p>
            Sa fiche sera supprimée définitivement.
            {listOf(selected) === TEAM && " Si cette personne a quitté l’hôtel, choisissez plutôt « Parti » dans Modifier : sa fiche sera gardée."}
          </p>
        </QuestionWindow>
      )}
    </div>
  );
}
