import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import "../styles/shared/navbar.css";
import { 
    MdAccountCircle, 
    MdSettings, 
    MdLogout, 
    MdPerson,
    MdMenu,
    MdClose,
    MdKeyboardArrowDown
} from "react-icons/md";
import NotificationCenter from "./NotificationCenter";
import { useAuth } from "../context/AuthContext";
import { useRole } from "../hooks/useRole";
import { useMessagesContext } from "../context/MessagesContext";

// Same pages and names as the sidebar
const MOBILE_LINKS = [
    { to: '/', label: 'Tableau de bord' },
    { to: '/messages', label: 'Messagerie' },
    { to: '/reservations', label: 'Réservations' },
    { to: '/rooms', label: 'Chambres' },
    { to: '/room-types', label: 'Types de chambres', adminOnly: true },
    { to: '/guests', label: 'Clients' },
    { to: '/staff', label: 'Personnel', adminOnly: true },
    { to: '/reports', label: 'Rapports', adminOnly: true },
    { to: '/helpdesk', label: "Centre d'aide" },
    { to: '/settings', label: 'Paramètres', adminOnly: true }
];

const Navbar = () => {
    const location = useLocation();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const dropdownRef = useRef(null);
    const mobileMenuRef = useRef(null);
    const mobileMenuButtonRef = useRef(null);
    const { user, logout } = useAuth();
    const { isAdmin } = useRole();
    const { newCount } = useMessagesContext();
    
    
    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
            if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target)
                && !mobileMenuButtonRef.current?.contains(event.target)) {
                setIsMobileMenuOpen(false);
            }
        };
        
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);
    
    // Close the menus once a page has been chosen
    useEffect(() => {
        setIsMobileMenuOpen(false);
        setIsDropdownOpen(false);
    }, [location.pathname]);

    // Don't show navbar on auth pages
    if (location.pathname === '/login' || location.pathname === '/signup') {
        return null;
    }

    return(
        <nav className="navbar">
            <button
                type="button"
                ref={mobileMenuButtonRef}
                className="mobile-menu-button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label={isMobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                aria-expanded={isMobileMenuOpen}
            >
                {isMobileMenuOpen ? <MdClose size={24} /> : <MdMenu size={24} />}
            </button>
            
            <div className="nav-brand">
                <Link to="/" className="brand">
                    <div className="hotel-logo">Hôtel Le Process</div>
                    <span className="brand-text">Administration</span>
                </Link>
            </div>
            
            <div className="nav-right">
                {/* Notification Center */}
                <NotificationCenter />
                
                {/* User Profile */}
                <div className="profile-section" ref={dropdownRef}>
                    <div
                        className="user-profile"
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
                        <div className="avatar">
                            <span className="avatar-text">{user?.firstName?.[0] || user?.username?.[0] || 'U'}</span>
                        </div>
                        <div className="user-info">
                            <span className="user-name-display">{user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : user?.username || 'User'}</span>
                            <span className="user-role">{user?.role === 'ADMIN' ? 'Administrateur' : 'Réceptionniste'}</span>
                        </div>
                        <MdKeyboardArrowDown className={`dropdown-arrow ${isDropdownOpen ? 'open' : ''}`} />
                    </div>
                    {isDropdownOpen && (
                        <div className="dropdown-menu">
                            <div className="dropdown-header">
                                <div className="dropdown-avatar">
                                    <span className="dropdown-avatar-text">{user?.firstName?.[0] || user?.username?.[0] || 'U'}</span>
                                </div>
                                <div className="dropdown-user-info">
                                    <span className="user-name">{user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : user?.username || 'User'}</span>
                                    <span className="user-email">{user?.email || ''}</span>
                                </div>
                            </div>
                            <div className="dropdown-divider"></div>
                            <Link to="/account" className="dropdown-item">
                                <MdPerson />
                                <span>Mon Profil</span>
                            </Link>
                            {isAdmin && (
                                <Link to="/settings" className="dropdown-item">
                                    <MdSettings />
                                    <span>Paramètres</span>
                                </Link>
                            )}
                            <div className="dropdown-divider"></div>
                            <button onClick={logout} className="dropdown-item logout-link">
                                <MdLogout />
                                <span>Déconnexion</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
            
            {/* Mobile menu overlay */}
            {isMobileMenuOpen && (
                <div className="mobile-menu" ref={mobileMenuRef}>
                    <nav className="mobile-nav-links" aria-label="Menu principal">
                        {MOBILE_LINKS.filter(link => isAdmin || !link.adminOnly).map(link => (
                            <Link
                                key={link.to}
                                to={link.to}
                                className={`mobile-nav-item ${location.pathname === link.to ? 'active' : ''}`}
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                {link.label}
                                {link.to === '/messages' && newCount > 0 && (
                                    <span className="mobile-nav-badge">{newCount > 99 ? '99+' : newCount}</span>
                                )}
                            </Link>
                        ))}
                    </nav>
                </div>
            )}
        </nav>
    );
};

export default Navbar;
