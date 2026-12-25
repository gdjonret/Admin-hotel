import React from 'react';
import { useAuth } from '../../context/AuthContext';
import './account.css';

const Account = () => {
  const { user } = useAuth();
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
  const rows = [
    ['Nom', fullName],
    ["Nom d'utilisateur", user?.username],
    ['E-mail', user?.email],
    ['Rôle', user?.role === 'ADMIN' ? 'Administrateur' : 'Réceptionniste'],
  ];

  return (
    <div className="account-page">
      <h1>Mon Profil</h1>
      <dl className="account-card">
        {rows.map(([label, value]) => (
          <div key={label} className="account-row">
            <dt>{label}</dt>
            <dd>{value || 'Non renseigné'}</dd>
          </div>
        ))}
      </dl>
      <p className="account-note">
        {user?.role === 'ADMIN'
          ? 'Pour modifier ces informations ou votre mot de passe, ouvrez Paramètres.'
          : "Pour modifier ces informations ou votre mot de passe, adressez-vous à l'administrateur."}
      </p>
    </div>
  );
};

export default Account;
