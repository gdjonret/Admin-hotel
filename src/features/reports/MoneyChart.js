import React, { useState } from 'react';
import { formatFCFA, formatNumber } from '../../lib/formatters';
import { bestBar, scaleFor } from './report';

/** Money received each day or month. Point at a bar, tap it or use the arrow keys to read its amount. */
const MoneyChart = ({ bars }) => {
  const [selected, setSelected] = useState(null);
  const best = bestBar(bars);
  if (!best) return <p className="report-empty">Aucun paiement reçu pendant cette période.</p>;

  const lines = scaleFor(best.amount);
  const top = lines[lines.length - 1];
  const heightOf = (amount) => `${(Math.max(0, amount) / top) * 100}%`;
  const last = bars.length - 1;
  const current = bars[selected];

  const onKeyDown = (event) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (event.key === 'Escape') setSelected(null);
    if (!move) return;
    event.preventDefault();
    setSelected((index) => (index === null ? 0 : Math.min(last, Math.max(0, index + move))));
  };

  return (
    <div className="report-chart">
      <div className="report-scale" aria-hidden="true" style={{ width: `${formatNumber(top).length}ch` }}>
        {lines.map((line) => (
          <span key={line} style={{ bottom: heightOf(line) }}>{formatNumber(line)}</span>
        ))}
      </div>
      <div className="report-plot">
        <div
          className="report-bars"
          role="group"
          tabIndex={0}
          aria-label="Argent reçu. Flèches gauche et droite pour lire chaque montant."
          onKeyDown={onKeyDown}
          onBlur={() => setSelected(null)}
          onPointerLeave={(event) => event.pointerType === 'mouse' && setSelected(null)}
        >
          {lines.slice(1).map((line) => (
            <i key={line} className="report-line" style={{ bottom: heightOf(line) }} />
          ))}
          {bars.map((bar, index) => (
            <div
              key={bar.key}
              data-testid={bar.key}
              className={`report-day ${bar === best ? 'best' : ''} ${index === selected ? 'selected' : ''}`}
              onPointerEnter={() => setSelected(index)}
              onClick={() => setSelected(index)}
            >
              <span style={{ height: heightOf(bar.amount) }} />
              {index === selected && (
                <div
                  className={`report-tip ${index < bars.length * 0.2 ? 'left' : ''} ${index >= bars.length * 0.8 ? 'right' : ''}`}
                  style={{ bottom: `calc(${heightOf(bar.amount)} + 8px)` }}
                >
                  {bar.name}
                  <strong>{formatFCFA(bar.amount)}</strong>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="report-days" aria-hidden="true">
          {bars.map((bar) => (
            <span key={bar.key}>
              {bar.initial ? <><b>{bar.mark}</b><i>{bar.initial}</i></> : bar.mark}
            </span>
          ))}
        </div>
      </div>
      <span className="report-spoken" aria-live="polite">
        {current ? `${current.name}, ${formatFCFA(current.amount)}` : ''}
      </span>
    </div>
  );
};

export default MoneyChart;
