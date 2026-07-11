import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import CategoryManager from './CategoryManager';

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

const baseCategory = { id: 'cat-1', name: 'Rent', type: 'expense', color: '#ef4444' };

function setup(categories = [baseCategory]) {
  mockUseFinance.mockReturnValue({ categories });
  mockUseAuth.mockReturnValue({ currentUser: { uid: 'u1' } });
  const utils = render(<CategoryManager />);
  fireEvent.click(screen.getByText('Manage Categories')); // opens the Sheet
  return utils;
}

beforeEach(() => {
  mockAddToast.mockClear();
  // MUST be reinstalled here every test — CRA's resetMocks:true wipes
  // automocked implementations before EVERY test (Phase 9's verified pitfall).
  db.addCategory.mockResolvedValue(undefined);
  db.deleteCategory.mockResolvedValue(undefined);
});

test('add category — expense type (default): calls addCategory with the exact hardcoded color/icon defaults', async () => {
  setup();

  fireEvent.change(screen.getByLabelText('New Category'), { target: { value: 'Groceries' } });
  fireEvent.click(screen.getByText('Add Category'));

  await waitFor(() => expect(db.addCategory).toHaveBeenCalledWith({
    uid: 'u1',
    name: 'Groceries',
    type: 'expense',
    color: '#ef4444',
    icon: 'Tag',
  }));
});

test('add category — income type: calls addCategory with income color default', async () => {
  setup();

  fireEvent.click(screen.getByText('Income'));
  fireEvent.change(screen.getByLabelText('New Category'), { target: { value: 'Salary' } });
  fireEvent.click(screen.getByText('Add Category'));

  await waitFor(() => expect(db.addCategory).toHaveBeenCalledWith({
    uid: 'u1',
    name: 'Salary',
    type: 'income',
    color: '#10b981',
    icon: 'Tag',
  }));
});

test('add category — submit button stays disabled until name is non-empty', () => {
  setup();

  const submitBtn = screen.getByText('Add Category').closest('button');
  expect(submitBtn).toBeDisabled();

  fireEvent.change(screen.getByLabelText('New Category'), { target: { value: 'Groceries' } });
  expect(submitBtn).not.toBeDisabled();
});

test('add category — failure path: shows a toast, not inline error text', async () => {
  db.addCategory.mockRejectedValue(new Error('network down'));
  setup();

  fireEvent.change(screen.getByLabelText('New Category'), { target: { value: 'Groceries' } });
  fireEvent.click(screen.getByText('Add Category'));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to add category.', duration: 4000 })
  ));
  expect(screen.queryByText(/Failed to add category: network down/)).not.toBeInTheDocument();
});

test('empty state: renders "No categories found" when there are no categories', () => {
  setup([]);

  expect(screen.getByText('No categories found')).toBeInTheDocument();
});

describe('undo-delete lifecycle with fake timers', () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  test('optimistic hide + undo cancels: undo reappears category and no deleteCategory call after timer', () => {
    setup();

    const trashBtn = document.querySelector('.hover\\:text-red-500');
    fireEvent.click(trashBtn);

    // Optimistic hide, before any timer advancement.
    expect(screen.queryByText('Rent')).not.toBeInTheDocument();
    expect(mockAddToast).toHaveBeenCalledTimes(1);
    expect(mockAddToast).toHaveBeenCalledWith(expect.objectContaining({
      message: 'Category deleted.',
      actionLabel: 'UNDO',
      duration: 5000,
      onAction: expect.any(Function),
    }));

    const { onAction } = mockAddToast.mock.calls[0][0];
    act(() => { onAction(); }); // simulate clicking UNDO

    expect(screen.getByText('Rent')).toBeInTheDocument();

    act(() => { jest.advanceTimersByTime(5000); });

    // onAction ran clearTimeout on the pending timer — deleteCategory never fires.
    expect(db.deleteCategory).not.toHaveBeenCalled();
  });

  test('timer fires without undo — deleteCategory is called', async () => {
    setup();

    const trashBtn = document.querySelector('.hover\\:text-red-500');
    fireEvent.click(trashBtn);

    expect(screen.queryByText('Rent')).not.toBeInTheDocument();

    await act(async () => {
      jest.advanceTimersByTime(5000);
      // Two flushed microtask ticks — advancing the fake timer only starts
      // the callback synchronously, the callback's own internal
      // `await deleteCategory(id)` still needs real microtask turns to resolve.
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(db.deleteCategory).toHaveBeenCalledWith('cat-1');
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

      // RESEARCH.md-verified true behavior (re-confirmed for CategoryManager/
      // deleteCategory specifically): the bare setTimeout has no useEffect
      // cleanup, no isMounted guard; unmounting cannot cancel it.
      expect(db.deleteCategory).toHaveBeenCalledWith('cat-1');
    }
  );

  test('timer fires and deleteCategory rejects — toast shown', async () => {
    db.deleteCategory.mockRejectedValue(new Error('permission denied'));
    setup();

    const trashBtn = document.querySelector('.hover\\:text-red-500');
    fireEvent.click(trashBtn);

    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockAddToast).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Failed to delete category.', duration: 4000 })
    );
  });
});
