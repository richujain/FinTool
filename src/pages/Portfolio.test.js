import { render, screen } from '@testing-library/react';
import Portfolio from './Portfolio';

const mockUseAuth = jest.fn();
jest.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseFinance = jest.fn();
jest.mock('../context/FinanceContext', () => ({
  useFinance: () => mockUseFinance(),
}));

const mockAddToast = jest.fn();
jest.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}));

const DEFAULT_FINANCE = {
  assets: [],
  assetHistory: [],
};

describe('Portfolio', () => {
  beforeEach(() => {
    mockAddToast.mockClear();
    mockUseFinance.mockReturnValue(DEFAULT_FINANCE);
  });

  test('isReadOnly=true with permissions.portfolio=false renders Access Restricted', () => {
    mockUseAuth.mockReturnValue({
      currentUser: { uid: 'dependent-uid' },
      isReadOnly: true,
      permissions: { dashboard: true, bills: true, portfolio: false, transactions: true },
    });

    render(<Portfolio />);

    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.queryByText('Portfolio')).not.toBeInTheDocument();
  });

  test('isReadOnly=true with permissions.portfolio=true renders normal page content', () => {
    mockUseAuth.mockReturnValue({
      currentUser: { uid: 'dependent-uid' },
      isReadOnly: true,
      permissions: { dashboard: true, bills: true, portfolio: true, transactions: true },
    });

    render(<Portfolio />);

    expect(screen.getByText('Portfolio')).toBeInTheDocument();
    expect(screen.queryByText('Access Restricted')).not.toBeInTheDocument();
  });

  test('isReadOnly=false renders normal page content regardless of permissions', () => {
    mockUseAuth.mockReturnValue({
      currentUser: { uid: 'owner-uid' },
      isReadOnly: false,
      permissions: { dashboard: false, bills: false, portfolio: false, transactions: false },
    });

    render(<Portfolio />);

    expect(screen.getByText('Portfolio')).toBeInTheDocument();
    expect(screen.queryByText('Access Restricted')).not.toBeInTheDocument();
  });
});
