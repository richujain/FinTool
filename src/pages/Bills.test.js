import { render, screen } from '@testing-library/react';
import Bills from './Bills';

const mockUseAuth = jest.fn();
jest.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseFinance = jest.fn();
jest.mock('../context/FinanceContext', () => ({
  useFinance: () => mockUseFinance(),
}));

const mockUseToast = jest.fn();
jest.mock('../context/ToastContext', () => ({
  useToast: () => mockUseToast(),
}));

const DEFAULT_FINANCE = {
  recurringBills: [],
  accounts: [],
  categories: [],
};

describe('Bills', () => {
  beforeEach(() => {
    mockUseFinance.mockReturnValue(DEFAULT_FINANCE);
    mockUseToast.mockReturnValue({ addToast: () => {} });
  });

  test('isReadOnly=true with permissions.bills=false renders Access Restricted, not the Bills heading', () => {
    mockUseAuth.mockReturnValue({
      currentUser: { uid: 'dependent-uid' },
      isReadOnly: true,
      permissions: { dashboard: true, bills: false, portfolio: true, transactions: true },
    });

    render(<Bills />);

    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.queryByText('Bills & Subscriptions')).not.toBeInTheDocument();
  });

  test('isReadOnly=true with permissions.bills=true renders the normal page heading', () => {
    mockUseAuth.mockReturnValue({
      currentUser: { uid: 'dependent-uid' },
      isReadOnly: true,
      permissions: { dashboard: true, bills: true, portfolio: true, transactions: true },
    });

    render(<Bills />);

    expect(screen.getByText('Bills & Subscriptions')).toBeInTheDocument();
    expect(screen.queryByText('Access Restricted')).not.toBeInTheDocument();
  });

  test('isReadOnly=false renders the normal page heading regardless of permissions', () => {
    mockUseAuth.mockReturnValue({
      currentUser: { uid: 'owner-uid' },
      isReadOnly: false,
      permissions: { dashboard: false, bills: false, portfolio: false, transactions: false },
    });

    render(<Bills />);

    expect(screen.getByText('Bills & Subscriptions')).toBeInTheDocument();
    expect(screen.queryByText('Access Restricted')).not.toBeInTheDocument();
  });
});
