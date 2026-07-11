import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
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

test('add account — failure path: shows a toast, not inline error text', async () => {
  db.addAccount.mockRejectedValue(new Error('network down'));
  setup();

  fireEvent.change(screen.getByLabelText('Account Name'), { target: { value: 'Vacation Fund' } });
  fireEvent.change(screen.getByLabelText('Starting Balance'), { target: { value: '250' } });
  fireEvent.click(screen.getByText('Add Account'));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to add account.', duration: 4000 })
  ));
  expect(screen.queryByText(/Failed to add account: network down/)).not.toBeInTheDocument();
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

test('balance adjustment — failure now shows a toast (ERR-01 fix)', async () => {
  db.adjustAccountBalance.mockRejectedValue(new Error('write failed'));
  setup();

  fireEvent.click(screen.getByTitle('Adjust Balance'));
  const balanceInput = screen.getAllByDisplayValue('100')[0];
  fireEvent.change(balanceInput, { target: { value: '175' } });

  const confirmBtn = document.querySelector('.text-green-500');
  fireEvent.click(confirmBtn);

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to update account balance.', duration: 4000 })
  ));
  expect(screen.getByTitle('Adjust Balance')).toBeInTheDocument(); // editingId still resets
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

describe('undo-delete lifecycle with fake timers', () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  test('optimistic hide + undo cancels: undo reappears account and no deleteAccount call after timer', () => {
    setup();

    const trashBtn = document.querySelector('.hover\\:text-red-500');
    fireEvent.click(trashBtn);

    // Optimistic hide, before any timer advancement.
    expect(screen.queryByText('Primary Checking')).not.toBeInTheDocument();
    expect(mockAddToast).toHaveBeenCalledTimes(1);
    expect(mockAddToast).toHaveBeenCalledWith(expect.objectContaining({
      message: 'Account deleted.',
      actionLabel: 'UNDO',
      duration: 5000,
      onAction: expect.any(Function),
    }));

    const { onAction } = mockAddToast.mock.calls[0][0];
    act(() => { onAction(); }); // simulate clicking UNDO

    expect(screen.getByText('Primary Checking')).toBeInTheDocument();

    act(() => { jest.advanceTimersByTime(5000); });

    // onAction ran clearTimeout on the pending timer — deleteAccount never fires.
    expect(db.deleteAccount).not.toHaveBeenCalled();
  });

  test('timer fires without undo — deleteAccount is called', async () => {
    setup();

    const trashBtn = document.querySelector('.hover\\:text-red-500');
    fireEvent.click(trashBtn);

    expect(screen.queryByText('Primary Checking')).not.toBeInTheDocument();

    await act(async () => {
      jest.advanceTimersByTime(5000);
      // Two flushed microtask ticks — advancing the fake timer only starts
      // the callback synchronously, the callback's own internal
      // `await deleteAccount(id)` still needs real microtask turns to resolve.
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(db.deleteAccount).toHaveBeenCalledWith('acct-1');
  });

  test(
    'unmounting before the timer fires does not throw, but the delete still proceeds ' +
    '(documents the un-cancelable-timer gap in CONCERNS.md — not fixed this phase)',
    async () => {
      const { unmount } = setup();

      const trashBtn = document.querySelector('.hover\\:text-red-500');
      fireEvent.click(trashBtn);

      expect(() => unmount()).not.toThrow();

      await act(async () => {
        jest.advanceTimersByTime(5000);
        await Promise.resolve();
        await Promise.resolve();
      });

      // RESEARCH.md-verified true behavior: the bare setTimeout has no
      // useEffect cleanup, no isMounted guard; unmounting cannot cancel it.
      expect(db.deleteAccount).toHaveBeenCalledWith('acct-1');
    }
  );

  test('multiple pending deletes are independent: deleting one account leaves the other untouched', async () => {
    const secondAccount = { id: 'acct-2', name: 'Emergency Savings', type: 'savings', currentBalance: 500 };
    setup([baseAccount, secondAccount]);

    const trashBtns = document.querySelectorAll('.hover\\:text-red-500');
    fireEvent.click(trashBtns[0]);

    expect(screen.queryByText('Primary Checking')).not.toBeInTheDocument();
    expect(screen.getByText('Emergency Savings')).toBeInTheDocument();

    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(db.deleteAccount).toHaveBeenCalledWith('acct-1');
    expect(db.deleteAccount).not.toHaveBeenCalledWith('acct-2');
    expect(screen.getByText('Emergency Savings')).toBeInTheDocument();
  });

  test('timer fires and deleteAccount rejects — toast shown', async () => {
    db.deleteAccount.mockRejectedValue(new Error('permission denied'));
    setup();

    const trashBtn = document.querySelector('.hover\\:text-red-500');
    fireEvent.click(trashBtn);

    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockAddToast).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Failed to delete account.', duration: 4000 })
    );
  });
});
