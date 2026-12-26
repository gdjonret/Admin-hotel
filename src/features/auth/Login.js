import React, { useRef, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { MdVisibility, MdVisibilityOff } from 'react-icons/md';
import http from '../../api/http';
import { Field, TextField } from '../../components/forms/Field';
import { useAuth } from '../../context/AuthContext';
import { reasonOf } from '../reservations/bookings';
import './login.css';

const NO_SERVER = 'Le serveur ne répond pas. Vérifiez la connexion Internet, puis réessayez dans une minute.';

export default function Login() {
  const { isAuthenticated, loading } = useAuth();
  const [params] = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const [forgotten, setForgotten] = useState(false);
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);
  const form = useRef(null);

  if (!loading && isAuthenticated) return <Navigate to="/" replace />;

  const signIn = async (event) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setProblem("Entrez votre nom d’utilisateur et votre mot de passe.");
      form.current.querySelector(username.trim() ? '[name="password"]' : '[name="username"]').focus();
      return;
    }
    setProblem('');
    setSending(true);
    try {
      const { data } = await http.post('/api/auth/login', { username: username.trim(), password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      window.location.assign('/'); // a full load, so that everything starts signed in
    } catch (error) {
      setProblem(error.response?.status < 500 ? reasonOf(error, NO_SERVER) : NO_SERVER);
      setSending(false);
    }
  };

  return (
    <main className="login">
      <form ref={form} className="fw login-card" onSubmit={signIn} noValidate>
        <p className="login-logo">Hôtel Le Process</p>
        <h1>Connexion</h1>

        {params.has('expired') && !problem && (
          <p className="fw-note" role="status">Votre session a expiré. Connectez-vous de nouveau.</p>
        )}
        {problem && <p className="login-problem" role="alert">{problem}</p>}

        <TextField label="Nom d’utilisateur ou e-mail" name="username" autoComplete="username" autoCapitalize="none"
          spellCheck={false} autoFocus value={username} onChange={setUsername} />
        <Field label="Mot de passe">
          {(tie) => (
            <div className="login-password">
              <input {...tie} className="fw-input" name="password" type={shown ? 'text' : 'password'} autoComplete="current-password"
                value={password} onChange={(event) => setPassword(event.target.value)} />
              <button type="button" aria-label={shown ? 'Cacher le mot de passe' : 'Afficher le mot de passe'} onClick={() => setShown(!shown)}>
                {shown ? <MdVisibilityOff size={20} aria-hidden="true" /> : <MdVisibility size={20} aria-hidden="true" />}
              </button>
            </div>
          )}
        </Field>

        <button type="submit" className="fw-button fw-primary" disabled={sending}>{sending ? 'Connexion…' : 'Se connecter'}</button>

        <button type="button" className="login-link" aria-expanded={forgotten} onClick={() => setForgotten(!forgotten)}>Mot de passe oublié ?</button>
        {forgotten && (
          <p className="login-help" role="status">
            Demandez à un administrateur de l’hôtel : il peut vous en donner un nouveau dans Paramètres.
          </p>
        )}
      </form>
    </main>
  );
}
