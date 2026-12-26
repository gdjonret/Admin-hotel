// Shown in place of a page that could not be displayed, instead of a white screen.
import React from 'react';
import './screens.css';

const RELOADED = 'reloadedAt';

/** The files of a page change with every new version of the site: an open tab may ask for one that is gone. */
const isMissingFile = (error) => error?.name === 'ChunkLoadError' || /loading( css)? chunk/i.test(error?.message || '');

/** Reloads by itself once a minute at most, so that a missing file can never cause a loop. */
const reloadOnce = () => {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED)) < 60000) return;
    sessionStorage.setItem(RELOADED, String(Date.now()));
    window.location.reload();
  } catch {
    // Without storage, the person uses the button
  }
};

export default class ErrorScreen extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error('Page error:', error);
    if (isMissingFile(error) && navigator.onLine !== false) reloadOnce();
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="screen-message" role="alert">
        <h1>Cette page n'a pas pu s'afficher</h1>
        <p>
          {isMissingFile(error)
            ? 'Une nouvelle version du site est peut-être disponible, ou la connexion Internet est coupée.'
            : 'Un problème est survenu. Rechargez la page pour continuer.'}
        </p>
        <button type="button" onClick={() => window.location.reload()}>Recharger la page</button>
      </div>
    );
  }
}
