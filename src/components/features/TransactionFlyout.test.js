import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TransactionFlyout from './TransactionFlyout';

const mockUseFinance = jest.fn();
jest.mock('../../context/FinanceContext', () => ({
  useFinance: () => mockUseFinance(),
}));

const mockUseAuth = jest.fn();
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

// Automock — no factory. Every named export of ../../lib/db becomes jest.fn().
// This component never imports useToast, so ToastContext is intentionally not mocked.
jest.mock('../../lib/db');
const db = require('../../lib/db');

const accounts = [{ id: 'acct-1', name: 'Primary Checking', currentBalance: 500 }];
const categories = [
  { id: 'cat-exp-1', name: 'Groceries', type: 'expense' },
  { id: 'cat-inc-1', name: 'Salary', type: 'income' },
];
const recurringBills = [];

beforeEach(() => {
  // MUST be reinstalled here every test — CRA's resetMocks:true wipes
  // automocked implementations before EVERY test (Phase 9's verified pitfall).
  db.addTransaction.mockResolvedValue(undefined);
  db.updateTransaction.mockResolvedValue(undefined);
  mockUseFinance.mockReturnValue({ categories, accounts, recurringBills });
  mockUseAuth.mockReturnValue({ currentUser: { uid: 'u1' } });
});

test('add-mode, happy path (expense, default type): calls addTransaction with correct shape', async () => {
  render(<TransactionFlyout />);
  fireEvent.click(screen.getByText('New Transaction'));

  fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '42.50' } });
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-01-15' } });

  fireEvent.click(screen.getByText('Save Transaction'));

  await waitFor(() => expect(db.addTransaction).toHaveBeenCalledWith(expect.objectContaining({
    uid: 'u1',
    amount: 42.5,
    type: 'expense',
    accountId: 'acct-1', // auto-selected via the component's own useEffect
    categoryId: 'cat-exp-1', // auto-selected: first category matching type === 'expense'
    date: '2026-01-15',
  })));
});

test('income-type toggle re-auto-selects category: submitting after clicking Income calls addTransaction with the income category', async () => {
  render(<TransactionFlyout />);
  fireEvent.click(screen.getByText('New Transaction'));

  fireEvent.click(screen.getByText('Income'));

  fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '100' } });
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-01-15' } });

  fireEvent.click(screen.getByText('Save Transaction'));

  await waitFor(() => expect(db.addTransaction).toHaveBeenCalledWith(expect.objectContaining({
    type: 'income',
    categoryId: 'cat-inc-1',
  })));
});

test('receiptUrl is a plain text field, passed through as-is in the addTransaction payload', async () => {
  render(<TransactionFlyout />);
  fireEvent.click(screen.getByText('New Transaction'));

  fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '10' } });
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-01-15' } });
  fireEvent.change(screen.getByLabelText('Receipt / Document URL (Optional)'), {
    target: { value: 'https://drive.google.com/my-receipt' },
  });

  fireEvent.click(screen.getByText('Save Transaction'));

  await waitFor(() => expect(db.addTransaction).toHaveBeenCalledWith(expect.objectContaining({
    receiptUrl: 'https://drive.google.com/my-receipt',
  })));
});

test('edit-mode: initialTx pre-fills fields and submit calls updateTransaction, not addTransaction', async () => {
  const initialTx = {
    id: 'tx-1',
    amount: 10,
    type: 'expense',
    categoryId: 'cat-exp-1',
    accountId: 'acct-1',
    date: '2026-01-01',
    description: 'old',
    receiptUrl: '',
  };
  render(<TransactionFlyout initialTx={initialTx} open={true} onOpenChange={jest.fn()} />);

  expect(screen.getByLabelText('Amount')).toHaveValue(10);

  fireEvent.click(screen.getByText('Update Transaction'));

  await waitFor(() => expect(db.updateTransaction).toHaveBeenCalledWith(
    initialTx.id,
    initialTx,
    expect.objectContaining({ amount: 10, type: 'expense', categoryId: 'cat-exp-1', accountId: 'acct-1' })
  ));
  expect(db.addTransaction).not.toHaveBeenCalled();
});

test('no-accounts state: renders placeholder instead of the form', () => {
  mockUseFinance.mockReturnValue({ categories, accounts: [], recurringBills: [] });
  render(<TransactionFlyout />);
  fireEvent.click(screen.getByText('New Transaction'));

  expect(screen.getByText(/Please add a Bank or Wallet Account first/)).toBeInTheDocument();
});

test('submit button stays disabled until an amount is entered (accountId auto-selects on open)', () => {
  render(<TransactionFlyout />);
  fireEvent.click(screen.getByText('New Transaction'));

  const submitBtn = screen.getByText('Save Transaction').closest('button');
  expect(submitBtn).toBeDisabled();

  fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '10' } });
  expect(submitBtn).not.toBeDisabled();
});
