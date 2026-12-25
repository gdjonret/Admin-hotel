import { act, fireEvent, render, screen } from '@testing-library/react';
import Reports from './Reports';
import http from '../../api/http';

jest.mock('../../api/http', () => ({ __esModule: true, default: { get: jest.fn() } }));

const report = (changes = {}) => ({
  from: '2026-12-01', to: '2026-12-03', inProgress: true,
  received: 90000, previousReceived: 45000, previousFrom: '2026-11-01', previousTo: '2026-11-03',
  daily: [{ date: '2026-12-01', amount: 20000 }, { date: '2026-12-02', amount: 0 }, { date: '2026-12-03', amount: 70000 }],
  reservationsMade: 3, withoutCountry: 1, countries: [{ name: 'Tchad', reservations: 2 }],
  nights: 4, availableNights: 36, soldAmount: 100000,
  roomTypes: [{ name: 'Standard', nights: 4, availableNights: 36, amount: 100000 }],
  ...changes
});
const text = () => document.body.textContent.replace(/[\u202f\u00a0]/g, ' ');

beforeEach(() => http.get.mockReset());

test('shows the three parts and the amount of the day pointed at', async () => {
  http.get.mockResolvedValue({ data: report() });
  render(<Reports />);
  await screen.findByText('Pays des clients');
  expect(text()).toContain('90 000 FCFA');
  expect(text()).toContain('+100 % par rapport à la période du 1er au 3 novembre');
  expect(text()).toContain('Meilleur jour : 3 décembre, 70 000 FCFA');
  expect(text()).toContain('4 sur 36');
  expect(text()).not.toContain('1er décembre20 000 FCFA');
  fireEvent.click(screen.getByTestId('2026-12-01'));
  expect(text()).toContain('1er décembre20 000 FCFA');
});

test('an empty month says so', async () => {
  http.get.mockResolvedValue({ data: report({
    received: 0, previousReceived: 0, reservationsMade: 0, withoutCountry: 0, countries: [],
    daily: [{ date: '2026-12-01', amount: 0 }, { date: '2026-12-02', amount: 0 }]
  }) });
  render(<Reports />);
  expect(await screen.findByText('Aucun paiement reçu pendant cette période.')).toBeTruthy();
  expect(screen.getByText('Aucune réservation faite pendant cette période.')).toBeTruthy();
  expect(text()).not.toContain('Meilleur jour');
});

test('a late answer never replaces the period chosen after it', async () => {
  const answers = [];
  http.get.mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
  render(<Reports />);
  fireEvent.change(screen.getByLabelText('Période'), { target: { value: 'last-month' } });
  expect(http.get.mock.calls[0][1].params.from > http.get.mock.calls[1][1].params.to).toBe(true);
  await act(async () => { answers[1]({ data: report({ received: 111 }) }); });
  await act(async () => { answers[0]({ data: report({ received: 999 }) }); });
  expect(text()).toContain('111 FCFA');
  expect(text()).not.toContain('999 FCFA');
});

test('a failure can be retried', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  http.get.mockRejectedValueOnce(new Error('panne')).mockResolvedValue({ data: report() });
  render(<Reports />);
  fireEvent.click(await screen.findByRole('button', { name: 'Réessayer' }));
  expect(await screen.findByText('Pays des clients')).toBeTruthy();
  console.error.mockRestore();
});

test('any month or any dates can be chosen', async () => {
  http.get.mockResolvedValue({ data: report() });
  render(<Reports />);
  await screen.findByText('Pays des clients');
  const asked = () => http.get.mock.calls[http.get.mock.calls.length - 1][1].params;

  fireEvent.change(screen.getByLabelText('Période'), { target: { value: 'one-month' } });
  const older = screen.getByLabelText('Mois').options[5].value;
  fireEvent.change(screen.getByLabelText('Mois'), { target: { value: older } });
  await screen.findByText('Pays des clients');
  expect(asked().from).toBe(`${older}-01`);

  fireEvent.change(screen.getByLabelText('Période'), { target: { value: 'dates' } });
  const calls = http.get.mock.calls.length;
  fireEvent.change(screen.getByLabelText('Du'), { target: { value: '2025-03-20' } });
  fireEvent.change(screen.getByLabelText('Au'), { target: { value: '2025-03-10' } });
  fireEvent.click(screen.getByRole('button', { name: 'Afficher' }));
  expect(screen.getByRole('alert').textContent).toMatch('avant');
  expect(http.get.mock.calls).toHaveLength(calls);

  fireEvent.change(screen.getByLabelText('Au'), { target: { value: '2025-04-10' } });
  fireEvent.click(screen.getByRole('button', { name: 'Afficher' }));
  await screen.findByText('Pays des clients');
  expect(asked()).toEqual({ from: '2025-03-20', to: '2025-04-10' });
  expect(screen.queryByRole('alert')).toBeNull();
});
