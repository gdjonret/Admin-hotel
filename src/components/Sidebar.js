// The menu on the left. « Réduire le menu » leaves only the icons.
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MdExpandLess, MdExpandMore, MdLogout } from 'react-icons/md';
import { TbLayoutSidebarLeftCollapse, TbLayoutSidebarLeftExpand } from 'react-icons/tb';
import '../styles/shared/layout.css';
import { useAuth } from '../context/AuthContext';
import { useMessagesContext } from '../context/MessagesContext';
import { useRole } from '../hooks/useRole';
import { PAGES, TOOLS, allowed, countText } from './pages';

const KEY = 'menuReduced';
const readChoice = () => { try { return localStorage.getItem(KEY) === 'yes'; } catch { return false; } };
const keepChoice = (reduced) => { try { localStorage.setItem(KEY, reduced ? 'yes' : 'no'); } catch { /* only a convenience */ } };

export default function Sidebar() {
  const { pathname } = useLocation();
  const { logout } = useAuth();
  const { isAdmin } = useRole();
  const { unreadCount } = useMessagesContext();
  const [collapsed, setCollapsed] = useState(readChoice);
  const inRooms = ['/rooms', '/room-types'].includes(pathname);
  const [roomsOpen, setRoomsOpen] = useState(inRooms);

  useEffect(() => { if (inRooms) setRoomsOpen(true); }, [inRooms]);
  useEffect(() => { keepChoice(collapsed); }, [collapsed]);

  const link = ({ to, label, Icon, counted }, inside = false) => {
    const count = counted ? unreadCount : 0;
    return (
      <li key={to}>
        <Link to={to} className={`nv-item ${pathname === to ? 'nv-current' : ''}`} title={collapsed ? label : undefined}
          aria-current={pathname === to ? 'page' : undefined}>
          {!inside && <Icon size={21} aria-hidden="true" />}
          <span className="nv-label">{label}</span>
          {count > 0 && <span className="nv-count">{countText(count)}</span>}
        </Link>
      </li>
    );
  };

  // With only the icons showing, « Chambres » first opens the menu
  const openRooms = () => {
    setRoomsOpen(collapsed || !roomsOpen);
    setCollapsed(false);
  };

  const group = ({ label, Icon, pages }) => (
    <li key={label}>
      <button type="button" className={`nv-item ${inRooms && (collapsed || !roomsOpen) ? 'nv-current' : ''}`}
        aria-expanded={roomsOpen && !collapsed} title={collapsed ? label : undefined} onClick={openRooms}>
        <Icon size={21} aria-hidden="true" />
        <span className="nv-label">{label}</span>
        {roomsOpen ? <MdExpandLess className="nv-arrow" size={20} aria-hidden="true" /> : <MdExpandMore className="nv-arrow" size={20} aria-hidden="true" />}
      </button>
      {roomsOpen && !collapsed && <ul className="nv-inside">{pages.map((page) => link(page, true))}</ul>}
    </li>
  );

  const Toggle = collapsed ? TbLayoutSidebarLeftExpand : TbLayoutSidebarLeftCollapse;
  const toggleText = collapsed ? 'Ouvrir le menu' : 'Réduire le menu';

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <nav aria-label="Menu principal">
        <ul>{allowed(PAGES, isAdmin).map((page) => (page.pages ? group(page) : link(page)))}</ul>
        <ul className="nv-tools">
          {allowed(TOOLS, isAdmin).map((page) => link(page))}
          <li>
            <button type="button" className="nv-item" title={collapsed ? 'Déconnexion' : undefined} onClick={logout}>
              <MdLogout size={21} aria-hidden="true" />
              <span className="nv-label">Déconnexion</span>
            </button>
          </li>
          <li>
            <button type="button" className="nv-item nv-quiet" title={collapsed ? toggleText : undefined} onClick={() => setCollapsed(!collapsed)}>
              <Toggle size={21} aria-hidden="true" />
              <span className="nv-label">{toggleText}</span>
            </button>
          </li>
        </ul>
      </nav>
    </aside>
  );
}
