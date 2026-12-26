import { act, fireEvent, render, screen } from '@testing-library/react';
import { ToastContainer } from 'react-toastify';
import http from '../api/http';
import AdminOnly from './AdminOnly';
import NotificationCenter from './NotificationCenter';

jest.mock('../api/http', () => ({ __esModule: true, default: { get: jest.fn(), put: jest.fn(), delete: jest.fn() } }));
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn(), Navigate: ({ to }) => <p>Vers {to}</p> }), { virtual: true });
jest.mock('../hooks/useRole', () => ({ useRole: () => ({ isAdmin: false, loading: false }) }));

test('a deleted notification can be brought back, and is deleted only when it is too late', async () => {
  jest.useFakeTimers();
  http.get.mockResolvedValue({ data: [{ id: 4, title: 'Paiement', message: 'Moussa a payé', isRead: false }] });
  http.delete.mockResolvedValue({});
  await act(async () => { render(<><NotificationCenter /><ToastContainer /></>); });
  fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }));
  const remove = async () => act(async () => { fireEvent.click(screen.getByRole('button', { name: /^Supprimer/ })); });

  await remove();
  expect(screen.queryByText('Moussa a payé')).toBeNull();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Annuler' })); });
  await act(async () => { jest.advanceTimersByTime(6000); });
  expect(screen.getByText('Moussa a payé')).toBeTruthy();
  expect(http.delete).not.toHaveBeenCalled();

  await remove();
  await act(async () => { jest.advanceTimersByTime(6000); });
  expect(http.delete).toHaveBeenCalledWith('/api/admin/notifications/4');
  jest.useRealTimers();
});

test('reception is told why an administrator page does not open', async () => {
  render(<><AdminOnly><p>Rapports</p></AdminOnly><ToastContainer /></>);
  expect(screen.getByText('Vers /')).toBeTruthy();
  expect(screen.queryByText('Rapports')).toBeNull();
  expect(await screen.findByText('Cette page est réservée aux administrateurs.')).toBeTruthy();
});
