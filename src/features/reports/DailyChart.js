import React, { useState } from 'react';
import { bestDay, dayLabel, dayNumber, money, scaleFor, showsNumber } from './monthlyReport';

const amountOnly = (amount) => money(amount).replace(' FCFA', '');

/** Money received each day. Point at a day, tap it or use the arrow keys to read its amount. */
const DailyChart = ({ daily }) => {
  const [selected, setSelected] = useState(null);
  const best = bestDay(daily);
  if (!best) return <p className="report-empty">Aucun paiement reçu pendant cette période.</p>;

  const lines = scaleFor(best.amount);
  const top = lines[lines.length - 1];
  const heightOf = (amount) => `${(Math.max(0, amount) / top) * 100}%`;
  const last = daily.length - 1;
  const current = daily[selected];

  const onKeyDown = (event) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (event.key === 'Escape') setSelected(null);
    if (!move) return;
    event.preventDefault();
    setSelected((day) => (day === null ? 0 : Math.min(last, Math.max(0, day + move))));
  };

  return (
    <div className="report-chart">
      <div className="report-scale" aria-hidden="true" style={{ width: `${amountOnly(top).length}ch` }}>
        {lines.map((line) => (
          <span key={line} style={{ bottom: heightOf(line) }}>{amountOnly(line)}</span>
        ))}
      </div>
      <div className="report-plot">
        <div
          className="report-bars"
          role="group"
          tabIndex={0}
          aria-label="Argent reçu chaque jour. Flèches gauche et droite pour lire chaque jour."
          onKeyDown={onKeyDown}
          onBlur={() => setSelected(null)}
          onPointerLeave={(event) => event.pointerType === 'mouse' && setSelected(null)}
        >
          {lines.slice(1).map((line) => (
            <i key={line} className="report-line" style={{ bottom: heightOf(line) }} />
          ))}
          {daily.map((day, index) => (
            <div
              key={day.date}
              data-testid={day.date}
              className={`report-day ${day === best ? 'best' : ''} ${index === selected ? 'selected' : ''}`}
              onPointerEnter={() => setSelected(index)}
              onClick={() => setSelected(index)}
            >
              <span style={{ height: heightOf(day.amount) }} />
              {index === selected && (
                <div
                  className={`report-tip ${index < 5 ? 'left' : ''} ${index > last - 5 ? 'right' : ''}`}
                  style={{ bottom: `calc(${heightOf(day.amount)} + 8px)` }}
                >
                  {dayLabel(day.date)}
                  <strong>{money(day.amount)}</strong>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="report-days" aria-hidden="true">
          {daily.map((day) => (
            <span key={day.date}>
              {showsNumber(dayNumber(day.date), daily.length) ? dayNumber(day.date) : ''}
            </span>
          ))}
        </div>
      </div>
      <span className="report-spoken" aria-live="polite">
        {current ? `${dayLabel(current.date)}, ${money(current.amount)}` : ''}
      </span>
    </div>
  );
};

export default DailyChart;
