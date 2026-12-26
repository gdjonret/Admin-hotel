import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Settings from './Settings';
import * as api from '../../api/users';
import { toast } from '../../utils/toast';
import { lastLoginText } from './accounts';

const mockUpdateMe = jest.fn();
jest.mock('../../api/users', () => ({ fetchUsers: jest.fn(), createUser: jest.fn(), updateUser: jest.fn(), changePassword: jest.fn(), changeAccess: jest.fn() }));
jest.mock('../../utils/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 1 }, updateMe: mockUpdateMe }) }));

const boss = { id: 1, username: 'boss', email: 'boss@example.test', firstName: 'Awa', lastName: 'Chef', role: 'ADMIN', active: true, lastLogin: null };
const mariam = { ...boss, id: 2, username: 'mariam', email: 'mariam@example.test', firstName: 'Mariam', lastName: 'Abakar', role: 'RECEPTIONIST' };

beforeEach(async () => {
  jest.clearAllMocks();
  api.fetchUsers.mockResolvedValue([boss, mariam]);
  render(<Settings />);
  await waitFor(() => expect(screen.queryByText('Chargement des comptes…')).toBeNull());
});

const row = (name) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

test('people cannot block themselves or change their own role', () => {
  fireEvent.click(row('Awa'));
  expect(screen.queryByText("Bloquer l’accès")).toBeNull();
  fireEvent.click(screen.getByText('Modifier'));
  expect(screen.queryByRole('button', { name: 'Réceptionniste' })).toBeNull();
});

test('changing my own name also changes it at the top', async () => {
  api.updateUser.mockResolvedValue({ ...boss, firstName: 'Awa Marie' });
  fireEvent.click(row('Awa'));
  fireEvent.click(screen.getByText('Modifier'));
  await act(async () => { fireEvent.click(screen.getByText('Enregistrer')); });
  expect(mockUpdateMe).toHaveBeenCalledWith(expect.objectContaining({ firstName: 'Awa Marie' }));
  expect(api.updateUser.mock.calls[0][1]).not.toHaveProperty('password');
});

test('blocking asks first, and a refusal is shown', async () => {
  api.changeAccess.mockRejectedValue(new Error('réseau'));
  fireEvent.click(row('Mariam'));
  fireEvent.click(screen.getByText("Bloquer l’accès"));
  expect(api.changeAccess).not.toHaveBeenCalled();
  await act(async () => { fireEvent.click(within(screen.getByRole('alertdialog')).getByText("Bloquer l’accès")); });
  expect(api.changeAccess).toHaveBeenCalledWith(2, false);
  expect(toast.error).toHaveBeenCalled();
});

test('two different passwords are not sent', async () => {
  fireEvent.click(row('Mariam'));
  fireEvent.click(screen.getByText('Changer le mot de passe'));
  fireEvent.change(screen.getByLabelText('Nouveau mot de passe'), { target: { value: 'example-one' } });
  fireEvent.change(screen.getByLabelText('Le même, encore une fois'), { target: { value: 'example-two' } });
  await act(async () => { fireEvent.click(screen.getByText('Enregistrer')); });
  expect(screen.getByText('Les deux mots de passe sont différents')).toBeTruthy();
  expect(api.changePassword).not.toHaveBeenCalled();
});

test('the last sign-in is written in words', () => {
  const now = new Date('2026-12-25T12:00:00Z');
  expect(lastLoginText('2026-12-25T07:05:00Z', now)).toBe("Aujourd’hui à 08:05");
  expect(lastLoginText('2026-12-24T07:05:00Z', now)).toBe('Hier à 08:05');
  expect(lastLoginText('2026-11-03T07:05:00Z', now)).toBe('3 novembre');
  expect(lastLoginText(null)).toBe('Jamais');
});
