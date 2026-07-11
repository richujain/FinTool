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

test('add category — failure path (current behavior, don\'t fix): shows inline error', async () => {
  db.addCategory.mockRejectedValue(new Error('network down'));
  setup();

  fireEvent.change(screen.getByLabelText('New Category'), { target: { value: 'Groceries' } });
  fireEvent.click(screen.getByText('Add Category'));

  await waitFor(() => expect(screen.getByText('Failed to add category: network down')).toBeInTheDocument());
});

test('empty state: renders "No categories found" when there are no categories', () => {
  setup([]);

  expect(screen.getByText('No categories found')).toBeInTheDocument();
});
