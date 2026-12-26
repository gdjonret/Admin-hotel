import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import '../reservations/bookings.css';
import './account.css';

export default function Account() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const rows = [
    ['Nom', [user?.firstName, user?.lastName].filter(Boolean).join(' ')],
    ["Nom d'utilisateur", user?.username],
    ['E-mail', user?.email],
    ['Rôle', isAdmin ? 'Administrateur' : 'Réceptionniste']
  ];

  return (
    <div className="bk-page">
      <header className="bk-header">
        <div>
          <h1>Mon profil</h1>
          <p>
            {isAdmin
              ? <>Pour modifier ces informations ou votre mot de passe, ouvrez <Link to="/settings">Paramètres</Link>.</>
              : "Pour modifier ces informations ou votre mot de passe, adressez-vous à l'administrateur."}
          </p>
        </div>
      </header>
      <dl className="account-card">
        {rows.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value || 'Non renseigné'}</dd></div>
        ))}
      </dl>
    </div>
  );
}
