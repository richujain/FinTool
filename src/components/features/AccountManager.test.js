import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AccountManager from './AccountManager';

const mockUseFinance = jest.fn();
jest.mock('../../context/FinanceContext', () => ({
  useFinance: () => mockUseFinance(),
}));

const mockUseAuth = jest.fn();
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockAddToast = jest.fn();
jest.mock('../../context/ToastContext', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}));

// Automock — no factory. Every named export of ../../lib/db becomes jest.fn().
jest.mock('../../lib/db');
const db = require('../../lib/db');

const baseAccount = { id: 'acct-1', name: 'Primary Checking', type: 'checking', currentBalance: 100 };

function setup(accounts = [baseAccount]) {
  mockUseFinance.mockReturnValue({ accounts });
  mockUseAuth.mockReturnValue({ currentUser: { uid: 'u1' } });
  const utils = render(<AccountManager />);
  fireEvent.click(screen.getByText('Manage Accounts')); // opens the Sheet
  return utils;
}

beforeEach(() => {
  mockAddToast.mockClear();
  // MUST be reinstalled here every test — CRA's resetMocks:true wipes
  // automocked implementations before EVERY test (Phase 9's verified pitfall).
  db.addAccount.mockResolvedValue(undefined);
  db.deleteAccount.mockResolvedValue(undefined);
  db.adjustAccountBalance.mockResolvedValue(undefined);
});

test('add account, happy path: calls addAccount with correct shape, resets form, closes Sheet', async () => {
  setup();

  fireEvent.change(screen.getByLabelText('Account Name'), { target: { value: 'Vacation Fund' } });
  fireEvent.change(screen.getByLabelText('Starting Balance'), { target: { value: '250' } });
  fireEvent.click(screen.getByText('Add Account'));

  await waitFor(() => expect(db.addAccount).toHaveBeenCalledWith({
    uid: 'u1',
    name: 'Vacation Fund',
    type: 'checking',
    currentBalance: 250,
  }));

  // Form resets and the Sheet closes afterward.
  await waitFor(() => expect(screen.queryByText('Manage your bank accounts and balances.')).not.toBeInTheDocument());
});

test('add account — submit button stays disabled until name AND balance are both present', () => {
  setup();

  const submitBtn = screen.getByText('Add Account').closest('button');
  expect(submitBtn).toBeDisabled();

  fireEvent.change(screen.getByLabelText('Account Name'), { target: { value: 'Vacation Fund' } });
  expect(submitBtn).toBeDisabled();

  fireEvent.change(screen.getByLabelText('Account Name'), { target: { value: '' } });
  fireEvent.change(screen.getByLabelText('Starting Balance'), { target: { value: '250' } });
  expect(submitBtn).toBeDisabled();

  fireEvent.change(screen.getByLabelText('Account Name'), { target: { value: 'Vacation Fund' } });
  expect(submitBtn).not.toBeDisabled();
});

test('add account — failure path (current behavior, don\'t fix): shows inline error, not a toast', async () => {
  db.addAccount.mockRejectedValue(new Error('network down'));
  setup();

  fireEvent.change(screen.getByLabelText('Account Name'), { target: { value: 'Vacation Fund' } });
  fireEvent.change(screen.getByLabelText('Starting Balance'), { target: { value: '250' } });
  fireEvent.click(screen.getByText('Add Account'));

  await waitFor(() => expect(screen.getByText('Failed to add account: network down')).toBeInTheDocument());
  expect(mockAddToast).not.toHaveBeenCalled();
});

test('balance adjustment, happy path: calls adjustAccountBalance with correct args and resets editingId', async () => {
  setup();

  fireEvent.click(screen.getByTitle('Adjust Balance'));
  const balanceInput = screen.getAllByDisplayValue('100')[0];
  fireEvent.change(balanceInput, { target: { value: '175' } });

  const confirmBtn = document.querySelector('.text-green-500');
  fireEvent.click(confirmBtn);

  await waitFor(() => expect(db.adjustAccountBalance).toHaveBeenCalledWith('acct-1', 100, 175, 'u1'));
  await waitFor(() => expect(screen.getByTitle('Adjust Balance')).toBeInTheDocument());
});

test('balance adjustment — no-op when the entered value equals the current balance', async () => {
  setup();

  fireEvent.click(screen.getByTitle('Adjust Balance'));
  const balanceInput = screen.getAllByDisplayValue('100')[0];
  fireEvent.change(balanceInput, { target: { value: '100' } });

  const confirmBtn = document.querySelector('.text-green-500');
  fireEvent.click(confirmBtn);

  await waitFor(() => expect(screen.getByTitle('Adjust Balance')).toBeInTheDocument());
  expect(db.adjustAccountBalance).not.toHaveBeenCalled();
});

test('balance adjustment — invalid (non-numeric) input does not call adjustAccountBalance', async () => {
  setup();

  fireEvent.click(screen.getByTitle('Adjust Balance'));
  const balanceInput = screen.getAllByDisplayValue('100')[0];
  fireEvent.change(balanceInput, { target: { value: 'not-a-number' } });

  const confirmBtn = document.querySelector('.text-green-500');
  fireEvent.click(confirmBtn);

  await waitFor(() => expect(screen.getByTitle('Adjust Balance')).toBeInTheDocument());
  expect(db.adjustAccountBalance).not.toHaveBeenCalled();
});

test('balance adjustment — silent failure (documented gap, do NOT fix): editingId still resets, no error UI', async () => {
  db.adjustAccountBalance.mockRejectedValue(new Error('write failed'));
  setup();

  fireEvent.click(screen.getByTitle('Adjust Balance'));
  const balanceInput = screen.getAllByDisplayValue('100')[0];
  fireEvent.change(balanceInput, { target: { value: '175' } });

  const confirmBtn = document.querySelector('.text-green-500');
  fireEvent.click(confirmBtn);

  await waitFor(() => expect(screen.getByTitle('Adjust Balance')).toBeInTheDocument());
  // This component's balance-adjustment catch block has no setError/toast call
  // at all — this positively documents the exact "Known Bug" CONCERNS.md flags,
  // for Phase 11 (ERR-01) to fix later.
  expect(document.querySelector('.text-red-600')).not.toBeInTheDocument();
});

test('cancel edit: clicking the X-icon cancel button does not call adjustAccountBalance, closes edit UI immediately', () => {
  setup();

  fireEvent.click(screen.getByTitle('Adjust Balance'));
  const cancelBtn = document.querySelector('.text-red-500');
  fireEvent.click(cancelBtn);

  expect(db.adjustAccountBalance).not.toHaveBeenCalled();
  expect(screen.getByTitle('Adjust Balance')).toBeInTheDocument();
});

test('empty state: renders "No accounts found" when there are no accounts', () => {
  setup([]);

  expect(screen.getByText('No accounts found')).toBeInTheDocument();
});
