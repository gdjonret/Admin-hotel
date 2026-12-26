import React, { useEffect, useState } from 'react';
import { MdPrint, MdWarning } from 'react-icons/md';
import http from '../../api/http';
import { todayYmdTZ } from '../../lib/dates';
import { formatFCFA, formatRoomType } from '../../lib/formatters';
import MoneyChart from './MoneyChart';
import {
  PERIODS, barsOf, bestText, comparison, countryRows, dateError, datesOf, monthsOffered, nightsText, periodLabel
} from './report';
import './reports.css';

/** The hotel over a period: money received, guests' countries and rooms sold. Administrators only. */
const Reports = () => {
  const [months] = useState(() => monthsOffered());
  const [period, setPeriod] = useState('month');
  const [month, setMonth] = useState(months[0].value);
  // Dates shown in the report, and dates being typed
  const [dates, setDates] = useState(() => datesOf('month'));
  const [typed, setTyped] = useState(dates);
  const [typedError, setTypedError] = useState(null);
  const [report, setReport] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Only the last period asked for may be shown, even if an earlier answer arrives after it
    let wanted = true;
    setReport(null);
    setFailed(false);
    http.get('/api/admin/reports/period', { params: dates })
      .then((response) => wanted && setReport(response.data))
      .catch((error) => {
        if (!wanted) return;
        console.error('Error loading the report:', error);
        setFailed(true);
      });
    return () => { wanted = false; };
  }, [dates, attempt]);

  const choosePeriod = (value) => {
    setPeriod(value);
    setTypedError(null);
    if (value === 'dates') setTyped(report ? { from: report.from, to: report.to } : dates);
    else setDates(datesOf(value === 'one-month' ? month : value));
  };

  const chooseMonth = (value) => {
    setMonth(value);
    setDates(datesOf(value));
  };

  const showDates = (event) => {
    event.preventDefault();
    const error = dateError(typed);
    setTypedError(error);
    if (!error) setDates(typed);
  };

  const bars = report ? barsOf(report.daily) : [];
  const best = report && bestText(bars);
  const change = report && comparison(report);
  const countries = report ? countryRows(report) : [];

  return (
    <div className="report-page">
      <div className="report-print-name">Hôtel Le Process</div>
      <div className="report-header">
        <div>
          <h1>Rapports</h1>
          <p>{report ? periodLabel(report.from, report.to) : periodLabel(dates.from, dates.to)}</p>
        </div>
        <div className="report-controls">
          <select aria-label="Période" value={period} onChange={(event) => choosePeriod(event.target.value)}>
            {PERIODS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
          {period === 'one-month' && (
            <select aria-label="Mois" value={month} onChange={(event) => chooseMonth(event.target.value)}>
              {months.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          )}
          <button type="button" className="report-print" disabled={!report} onClick={() => window.print()}>
            <MdPrint size={18} />
            Imprimer
          </button>
        </div>
      </div>

      {period === 'dates' && (
        <form className="report-panel report-dates" onSubmit={showDates} noValidate>
          <label>
            Du
            <input
              type="date"
              max={todayYmdTZ()}
              value={typed.from}
              onChange={(event) => setTyped({ ...typed, from: event.target.value })}
            />
          </label>
          <label>
            Au
            <input
              type="date"
              max={todayYmdTZ()}
              value={typed.to}
              onChange={(event) => setTyped({ ...typed, to: event.target.value })}
            />
          </label>
          <button type="submit">Afficher</button>
          {typedError && <p role="alert">{typedError}</p>}
        </form>
      )}

      {failed && (
        <div className="report-notice" role="alert">
          <MdWarning size={20} />
          <span>Le rapport n’a pas pu être chargé. Vérifiez la connexion Internet, puis réessayez.</span>
          <button type="button" onClick={() => setAttempt(attempt + 1)}>Réessayer</button>
        </div>
      )}
      {!report && !failed && <p className="report-panel report-empty" role="status">Chargement du rapport…</p>}

      {report && (
        <>
          <section className="report-panel report-money">
            <h2>Argent reçu</h2>
            <div className="report-total">{formatFCFA(report.received)}</div>
            <p className="report-notes">
              <span className={change.tone}>{change.text}</span>
              {best && <span>{best}</span>}
            </p>
            {bars.length > 1 && <MoneyChart bars={bars} />}
          </section>

          <div className="report-columns">
            <section className="report-panel">
              <div className="report-title">
                <h2>Pays des clients</h2>
                <span>
                  {report.reservationsMade} réservation{report.reservationsMade > 1 ? 's faites' : ' faite'}
                </span>
              </div>
              {countries.length === 0 ? (
                <p className="report-empty">Aucune réservation faite pendant cette période.</p>
              ) : (
                <ul className="report-countries">
                  {countries.map((row) => (
                    <li key={row.name} className={row.tone}>
                      <span className="name">{row.name}</span>
                      <span className="bar" aria-hidden="true"><i style={{ width: `${row.width}%` }} /></span>
                      <strong>{row.count}</strong>
                      <span className="percent">{row.percent} %</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="report-panel">
              <div className="report-title"><h2>Chambres les plus vendues</h2></div>
              <table className="report-rooms">
                <thead>
                  <tr>
                    <th scope="col">Type</th>
                    <th scope="col">Nuits vendues</th>
                    <th scope="col">Montant</th>
                  </tr>
                </thead>
                <tbody>
                  {report.roomTypes.map((type) => (
                    <tr key={type.name}>
                      <th scope="row">{formatRoomType(type.name)}</th>
                      <td>{nightsText(type.nights, type.availableNights)}</td>
                      <td>{formatFCFA(type.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">Total</th>
                    <td>{nightsText(report.nights, report.availableNights)}</td>
                    <td>{formatFCFA(report.soldAmount)}</td>
                  </tr>
                </tfoot>
              </table>
            </section>
          </div>
        </>
      )}
    </div>
  );
};

export default Reports;
