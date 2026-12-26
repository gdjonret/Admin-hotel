// The thin line at the top while a page is being fetched.
import React from 'react';
import './screens.css';

export default function PageLoading() {
  return (
    <div className="page-loading" role="status">
      <p>Chargement…</p>
    </div>
  );
}
