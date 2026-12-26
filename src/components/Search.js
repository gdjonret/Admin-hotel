// The search field at the top of a list, and what is shown when nothing matches.
import React, { useRef } from 'react';
import { MdClose, MdSearch } from 'react-icons/md';

export function SearchField({ label, placeholder, value, onChange }) {
  const input = useRef(null);
  return (
    <div className="bk-search">
      <MdSearch size={20} aria-hidden="true" />
      <input ref={input} type="search" aria-label={label} placeholder={placeholder} value={value}
        onChange={(event) => onChange(event.target.value)} />
      {value && (
        <button type="button" aria-label="Effacer la recherche" onClick={() => { onChange(''); input.current?.focus(); }}>
          <MdClose size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function NothingFound({ children, onClear }) {
  return (
    <div className="bk-message">
      <p>{children}</p>
      <button type="button" className="bk-secondary" onClick={onClear}>Effacer la recherche</button>
    </div>
  );
}
