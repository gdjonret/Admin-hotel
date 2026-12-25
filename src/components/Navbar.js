// The bar at the top: logo, notifications, account, and the menu on a phone.
import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MdClose, MdKeyboardArrowDown, MdLogout, MdMenu, MdPerson, MdPersonOutline, MdSettings } from 'react-icons/md';
import '../styles/shared/layout.css';
import { useAuth } from '../context/AuthContext';
import { useMessagesContext } from '../context/MessagesContext';
import { useRole } from '../hooks/useRole';
import NotificationCenter from './NotificationCenter';
import { PAGES, TOOLS, allowed, countText } from './pages';
import useMenu from './useMenu';

export default function Navbar() {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const { isAdmin } = useRole();
  const { unreadCount } = useMessagesContext();
  const { open: menuOpen, setOpen: setMenuOpen, ref: menuRef } = useMenu();
  const { open: accountOpen, setOpen: setAccountOpen, ref: accountRef } = useMenu();

  // Close the menus once a page has been chosen
  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [pathname, setMenuOpen, setAccountOpen]);

  const name = user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : user?.username || 'User';

  const link = ({ to, label, shortLabel, Icon, counted }) => (
    <li key={to}>
      <Link to={to} className={`nv-item ${pathname === to ? 'nv-current' : ''}`} aria-current={pathname === to ? 'page' : undefined}
        onClick={() => setMenuOpen(false)}>
        <Icon size={22} aria-hidden="true" />
        <span className="nv-label">{shortLabel || label}</span>
        {counted && unreadCount > 0 && <span className="nv-count">{countText(unreadCount)}</span>}
      </Link>
    </li>
  );

  return (
    <header className="navbar">
      <div className="nv-phone" ref={menuRef}>
        <button type="button" className="nv-icon" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <MdClose size={24} /> : <MdMenu size={24} />}
        </button>
        {menuOpen && (
          <nav className="nv-phone-menu" aria-label="Menu principal">
            <ul>{allowed(PAGES, isAdmin).flatMap((page) => page.pages || [page]).map(link)}</ul>
            <ul className="nv-tools">
              {allowed(TOOLS, isAdmin).map(link)}
              <li>
                <button type="button" className="nv-item" onClick={logout}>
                  <MdLogout size={22} aria-hidden="true" />
                  <span className="nv-label">Déconnexion</span>
                </button>
              </li>
            </ul>
          </nav>
        )}
      </div>

      <Link to="/" className="nv-logo">Hôtel Le Process</Link>

      <div className="nv-right">
        <NotificationCenter />
        <div className="nv-account" ref={accountRef}>
          <button type="button" className="nv-user" aria-label={`Mon compte, ${name}`} aria-expanded={accountOpen} onClick={() => setAccountOpen(!accountOpen)}>
            <MdPersonOutline className="nv-person" size={24} aria-hidden="true" />
            <span className="nv-name">
              <strong>{name}</strong>
              <span>{user?.role === 'ADMIN' ? 'Administrateur' : 'Réceptionniste'}</span>
            </span>
            <MdKeyboardArrowDown className="nv-arrow" size={20} aria-hidden="true" />
          </button>
          {accountOpen && (
            <div className="nv-panel nv-account-panel">
              <p className="nv-who"><strong>{name}</strong>{user?.email && <span>{user.email}</span>}</p>
              <Link to="/account" onClick={() => setAccountOpen(false)}><MdPerson size={20} aria-hidden="true" /> Mon profil</Link>
              {isAdmin && <Link to="/settings" onClick={() => setAccountOpen(false)}><MdSettings size={20} aria-hidden="true" /> Paramètres</Link>}
              <button type="button" className="nv-leave" onClick={logout}><MdLogout size={20} aria-hidden="true" /> Déconnexion</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
