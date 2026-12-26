import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Staff from './Staff';
import * as api from '../../api/staff';
import { toast } from '../../utils/toast';
import { hiredText } from './staffList';

jest.mock('../../api/staff', () => ({ fetchStaff: jest.fn(), createStaff: jest.fn(), updateStaff: jest.fn(), deleteStaff: jest.fn() }));
jest.mock('../../utils/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const issa = { id: 1, firstName: 'Issa', lastName: 'Mahamat', email: null, phone: '+23566000103', position: 'Gardien', joinDate: '2024-06-01', status: 'Active', salary: 80000 };
const denis = { ...issa, id: 2, firstName: 'Denis', lastName: 'Mbaye', position: 'Chauffeur', status: 'Terminated', salary: null };

beforeEach(async () => {
  jest.clearAllMocks();
  api.fetchStaff.mockResolvedValue([issa, denis]);
  render(<Staff />);
  await waitFor(() => expect(screen.queryByText('Chargement du personnel…')).toBeNull());
});

const row = (name) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

test('the salary is read in the details only', () => {
  expect(screen.queryByText(/80.000/)).toBeNull();
  fireEvent.click(row('Issa'));
  expect(screen.getByText(/80.000/)).toBeTruthy();
  expect(screen.getByText('1er juin 2024')).toBeTruthy();
});

test('the search works when somebody has no e-mail, and looks among those who left', () => {
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'chauffeur' } });
  expect(row('Denis')).toBeTruthy();
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
  expect(screen.getByText('Personne ne correspond à « zzz ».')).toBeTruthy();
});

test('an employee without e-mail can leave, and the salary can be removed', async () => {
  api.updateStaff.mockResolvedValue({ ...issa, status: 'Terminated' });
  fireEvent.click(row('Issa'));
  fireEvent.click(screen.getByText('Modifier'));
  fireEvent.click(screen.getByRole('button', { name: 'Parti' }));
  fireEvent.change(screen.getByLabelText('Salaire (FCFA) (facultatif)'), { target: { value: '' } });
  await act(async () => { fireEvent.click(screen.getByText('Enregistrer')); });
  expect(api.updateStaff).toHaveBeenCalledWith(1, expect.objectContaining({ email: null, salary: null, status: 'Terminated', phone: '+23566000103' }));
  expect(screen.getByRole('button', { name: 'Partis 1' }).getAttribute('aria-current')).toBe('true');
});

test('an incomplete form is not sent', async () => {
  fireEvent.click(screen.getByText('Ajouter un employé'));
  await act(async () => { fireEvent.click(screen.getByText('Ajouter')); });
  expect(screen.getByText('Entrez le prénom')).toBeTruthy();
  expect(screen.getByText('Entrez le poste')).toBeTruthy();
  expect(api.createStaff).not.toHaveBeenCalled();
});

test('a refused deletion is shown', async () => {
  api.deleteStaff.mockRejectedValue(new Error('réseau'));
  fireEvent.click(row('Issa'));
  fireEvent.click(screen.getByText('Supprimer'));
  await act(async () => { fireEvent.click(within(screen.getByRole('alertdialog')).getByText('Supprimer')); });
  expect(toast.error).toHaveBeenCalled();
  expect(row('Issa')).toBeTruthy();
});

test('the hire date always has its year', () => {
  expect(hiredText('2026-03-12')).toBe('12 mars 2026');
  expect(hiredText(null)).toBe('—');
});
