import React, { useEffect, useState } from 'react';
import { MdChevronLeft, MdPrint, MdWarning } from 'react-icons/md';
import http from '../../api/http';
import DailyChart from './DailyChart';
import { bestDay, comparison, countryRows, dayLabel, money, monthsOffered, periodLabel } from './monthlyReport';
import './reports.css';

/** One month of the hotel: money received, guests' countries and rooms sold. Administrators only. */
const Reports = () => {
  const [months] = useState(() => monthsOffered());
  const [month, setMonth] = useState(months[0].value);
  const [report, setReport] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Only the last month asked for may be shown, even if an earlier answer arrives after it
    let wanted = true;
    setReport(null);
    setFailed(false);
    http.get('/api/admin/reports/month', { params: { month } })
      .then((response) => wanted && setReport(response.data))
      .catch((error) => {
        if (!wanted) return;
        console.error('Error loading the monthly report:', error);
        setFailed(true);
      });
    return () => { wanted = false; };
  }, [month, attempt]);

  const position = months.findIndex((option) => option.value === month);
  const best = report && bestDay(report.daily);
  const change = report && comparison(report);
  const countries = report ? countryRows(report) : [];

  return (
    <div className="report-page">
      <div className="report-print-name">Hôtel Le Process</div>
      <div className="report-header">
        <div>
          <h1>Rapports</h1>
          <p>{report ? periodLabel(report.from, report.to) : months[position].label}</p>
        </div>
        <div className="report-controls">
          <button
            type="button"
            className="report-previous"
            aria-label="Mois précédent"
            disabled={position === months.length - 1}
            onClick={() => setMonth(months[position + 1].value)}
          >
            <MdChevronLeft size={22} />
          </button>
          <select aria-label="Mois" value={month} onChange={(event) => setMonth(event.target.value)}>
            {months.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button type="button" className="report-print" disabled={!report} onClick={() => window.print()}>
            <MdPrint size={18} />
            Imprimer
          </button>
        </div>
      </div>

      {failed && (
        <div className="report-notice" role="alert">
          <MdWarning size={20} />
          <span>Impossible de charger le rapport. Vérifiez la connexion internet.</span>
          <button type="button" onClick={() => setAttempt(attempt + 1)}>Réessayer</button>
        </div>
      )}
      {!report && !failed && <p className="report-panel report-empty" role="status">Chargement du rapport...</p>}

      {report && (
        <>
          <section className="report-panel report-money">
            <h2>Argent reçu</h2>
            <div className="report-total">{money(report.received)}</div>
            <p className="report-notes">
              <span className={change.tone}>{change.text}</span>
              {best && <span>Meilleur jour : {dayLabel(best.date)}, {money(best.amount)}</span>}
            </p>
            <DailyChart key={month} daily={report.daily} />
          </section>

          <div className="report-columns">
            <section className="report-panel">
              <div className="report-title">
                <h2>Pays des clients</h2>
                <span>
                  {report.reservationsMade} réservation{report.reservationsMade > 1 ? 's faites' : ' faite'} ce mois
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
                      <span className="percent">{row.percent} %</span>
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
                      <th scope="row">{type.name}</th>
                      <td>{type.nights} sur {type.availableNights}</td>
                      <td>{money(type.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">Total</th>
                    <td>{report.nights} sur {report.availableNights}</td>
                    <td>{money(report.soldAmount)}</td>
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
