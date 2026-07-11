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

const mockAddToast = jest.fn();
jest.mock('../../context/ToastContext', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}));

// Automock — no factory. Every named export of ../../lib/db becomes jest.fn().
jest.mock('../../lib/db');
const db = require('../../lib/db');

const accounts = [{ id: 'acct-1', name: 'Primary Checking', currentBalance: 500 }];
const categories = [
  { id: 'cat-exp-1', name: 'Groceries', type: 'expense' },
  { id: 'cat-inc-1', name: 'Salary', type: 'income' },
];
const recurringBills = [];

beforeEach(() => {
  mockAddToast.mockClear();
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

test('failure path: shows a toast, not inline error text', async () => {
  db.addTransaction.mockRejectedValue(new Error('network down'));
  render(<TransactionFlyout />);
  fireEvent.click(screen.getByText('New Transaction'));

  fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '10' } });
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-01-15' } });

  fireEvent.click(screen.getByText('Save Transaction'));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to save transaction.', duration: 4000 })
  ));
  expect(screen.queryByText(/Failed to add transaction: network down/)).not.toBeInTheDocument();
});

describe('duplicate-bill warning dialog', () => {
  // The component derives "now" from the form's own `date` field (not the
  // real wall-clock date), so a fixed date + a lastPaidDate sharing the same
  // month/year is fully deterministic regardless of when the suite runs.
  const duplicateRecurringBills = [
    { id: 'bill-1', name: 'Netflix', frequency: 'monthly', lastPaidDate: '2026-03-01' },
  ];

  beforeEach(() => {
    mockUseFinance.mockReturnValue({ categories, accounts, recurringBills: duplicateRecurringBills });
  });

  function openFillAndSubmit() {
    fireEvent.click(screen.getByText('New Transaction'));
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '15' } });
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-03-15' } });
    fireEvent.change(screen.getByLabelText('Description (Optional)'), {
      target: { value: 'Netflix subscription' },
    });
    fireEvent.click(screen.getByText('Save Transaction'));
  }

  test('duplicate description shows the warning dialog instead of saving immediately', () => {
    render(<TransactionFlyout />);
    openFillAndSubmit();

    expect(screen.getByText('Potential Duplicate')).toBeInTheDocument();
    expect(db.addTransaction).not.toHaveBeenCalled();
  });

  test('clicking "Yes, Proceed" then saves', async () => {
    render(<TransactionFlyout />);
    openFillAndSubmit();

    fireEvent.click(screen.getByText('Yes, Proceed'));

    await waitFor(() => expect(db.addTransaction).toHaveBeenCalledWith(expect.objectContaining({
      amount: 15,
      description: 'Netflix subscription',
      date: '2026-03-15',
    })));
  });

  test('clicking "Cancel" closes the dialog without saving', async () => {
    render(<TransactionFlyout />);
    openFillAndSubmit();

    fireEvent.click(screen.getByText('Cancel'));

    await waitFor(() => expect(screen.queryByText('Potential Duplicate')).not.toBeInTheDocument());
    expect(db.addTransaction).not.toHaveBeenCalled();
  });
});
