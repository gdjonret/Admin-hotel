import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Messages from './Messages';
import * as api from '../../api/messages';
import { fetchGuests } from '../../api/guests';
import { toast } from '../../utils/toast';
import { decode, gmailUrl } from './messageText';

const mockNavigate = jest.fn();
const mockRefresh = jest.fn();
let mockIsAdmin = true;
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }), { virtual: true });
jest.mock('../../api/messages', () => ({ fetchMessages: jest.fn(), markAsRead: jest.fn(), deleteMessage: jest.fn() }));
jest.mock('../../api/guests', () => ({ fetchGuests: jest.fn() }));
jest.mock('../../utils/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('../../hooks/useRole', () => ({ useRole: () => ({ isAdmin: mockIsAdmin }) }));
jest.mock('../../context/MessagesContext', () => ({ useMessagesContext: () => ({ unreadCount: 1, refreshUnreadCount: mockRefresh }) }));

const message = (id, senderName, status, isRead) => ({
  id, senderName, senderEmail: `${senderName.toLowerCase()}@example.test`, subject: `Sujet ${id}`, message: 'Bonjour, l&#39;heure ?', status, isRead, createdAt: '2026-12-20T10:00:00Z'
});

beforeEach(async () => {
  jest.clearAllMocks();
  mockIsAdmin = true;
  api.fetchMessages.mockResolvedValue([message(1, 'Amina', 'NEW', false), message(2, 'Jean', 'PENDING', true), message(3, 'Paul', 'REPLIED', true)]);
  api.markAsRead.mockResolvedValue({});
  fetchGuests.mockResolvedValue([{ id: 9, email: 'Jean@example.test' }]);
});

const show = async () => {
  render(<Messages />);
  await waitFor(() => expect(screen.queryByText('Chargement des messages…')).toBeNull());
};
const row = (name) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

test('a message is read only when it is opened', async () => {
  await show();
  expect(api.markAsRead).not.toHaveBeenCalled();
  expect(screen.getByText('Choisissez un message pour le lire.')).toBeTruthy();
  await act(async () => { fireEvent.click(row('Amina')); });
  expect(api.markAsRead).toHaveBeenCalledWith(1);
  expect(mockRefresh).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('(non lu)')).toBeNull();
  expect(within(screen.getByRole('article')).getByText("Bonjour, l'heure ?")).toBeTruthy();
});

test('the warning stays when the server did not keep the reading', async () => {
  api.markAsRead.mockRejectedValue(new Error('réseau'));
  await show();
  await act(async () => { fireEvent.click(row('Amina')); });
  expect(mockRefresh).not.toHaveBeenCalled();
  expect(screen.getByText('(non lu)')).toBeTruthy();
});

test('a refused deletion is shown and keeps the message', async () => {
  api.deleteMessage.mockRejectedValue(new Error('réseau'));
  await show();
  await act(async () => { fireEvent.click(row('Jean')); });
  fireEvent.click(screen.getByText('Supprimer'));
  await act(async () => { fireEvent.click(within(screen.getByRole('alertdialog')).getByText('Supprimer')); });
  expect(api.deleteMessage).toHaveBeenCalledWith(2);
  expect(toast.error).toHaveBeenCalled();
  expect(row('Jean')).toBeTruthy();
});

test('every message is in one list, and a client is recognised', async () => {
  await show();
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
  expect(screen.queryByText(/trait/i)).toBeNull();
  await act(async () => { fireEvent.click(row('Jean')); });
  fireEvent.click(screen.getByText('Voir le client'));
  expect(mockNavigate).toHaveBeenCalledWith('/guests', { state: { guestId: 9 } });
});

test('only an administrator can delete', async () => {
  mockIsAdmin = false;
  await show();
  await act(async () => { fireEvent.click(row('Amina')); });
  expect(screen.queryByText('Supprimer')).toBeNull();
});

test('the text is shown as it was written, never as a page', () => {
  expect(decode('&lt;img src=x&gt; <b>oui</b><br>non')).toBe('<img src=x> oui\nnon');
  expect(gmailUrl({ email: 'a@example.test', subject: 'Prix & dates' })).toContain('su=Re%3A+Prix+%26+dates');
});
