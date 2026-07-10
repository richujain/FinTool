import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from './Dashboard';

const mockUseAuth = jest.fn();
jest.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock('../context/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: () => {} }),
}));

const mockUseFinance = jest.fn();
jest.mock('../context/FinanceContext', () => ({
  useFinance: () => mockUseFinance(),
}));

jest.mock('../components/features/TransactionList', () => () => <div data-testid="transaction-list-stub" />);
jest.mock('../components/features/CategoryManager', () => () => <div data-testid="category-manager-stub" />);
jest.mock('../components/features/AccountManager', () => () => <div data-testid="account-manager-stub" />);
jest.mock('../components/features/TransactionFlyout', () => () => <div data-testid="transaction-flyout-stub" />);
jest.mock('../components/features/charts/CategoryDonutChart', () => ({
  CategoryDonutChart: () => <div data-testid="category-donut-chart-stub" />,
}));
jest.mock('../components/features/charts/IncomeExpenseBarChart', () => ({
  IncomeExpenseBarChart: () => <div data-testid="income-expense-bar-chart-stub" />,
}));
jest.mock('../components/features/charts/SavingsLineChart', () => ({
  SavingsLineChart: () => <div data-testid="savings-line-chart-stub" />,
}));
jest.mock('../components/features/LegacyCheckupBanner', () => () => <div data-testid="legacy-checkup-banner-stub" />);

const DEFAULT_FINANCE = {
  transactions: [],
  categories: [],
  preferences: { billingCycleStartDay: 1 },
  cycleRange: { startDate: new Date('2026-01-01'), endDate: new Date('2026-01-31') },
  recurringBills: [],
};

function renderDashboard() {
  return render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>
  );
}

describe('Dashboard', () => {
  beforeEach(() => {
    mockUseFinance.mockReturnValue(DEFAULT_FINANCE);
  });

  test('isReadOnly=false renders full dashboard content including TransactionList and no AccessRestricted', () => {
    mockUseAuth.mockReturnValue({
      currentUser: { uid: 'owner-uid' },
      isReadOnly: false,
      permissions: { dashboard: true, bills: true, portfolio: true, transactions: true },
    });

    renderDashboard();

    expect(screen.getByTestId('transaction-list-stub')).toBeInTheDocument();
    expect(screen.getByText('Total Income')).toBeInTheDocument();
    expect(screen.queryByText('Access Restricted')).not.toBeInTheDocument();
  });

  test('isReadOnly=true with permissions.dashboard=false renders only AccessRestricted, no Summary Cards/Charts/TransactionList', () => {
    mockUseAuth.mockReturnValue({
      currentUser: { uid: 'dependent-uid' },
      isReadOnly: true,
      permissions: { dashboard: false, bills: true, portfolio: true, transactions: true },
    });

    renderDashboard();

    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.queryByTestId('transaction-list-stub')).not.toBeInTheDocument();
    expect(screen.queryByText('Total Income')).not.toBeInTheDocument();
    expect(screen.queryByTestId('category-donut-chart-stub')).not.toBeInTheDocument();
  });

  test('isReadOnly=true with permissions.dashboard=true but permissions.transactions=false renders Summary Cards/Charts normally but AccessRestricted in place of TransactionList', () => {
    mockUseAuth.mockReturnValue({
      currentUser: { uid: 'dependent-uid' },
      isReadOnly: true,
      permissions: { dashboard: true, bills: true, portfolio: true, transactions: false },
    });

    renderDashboard();

    expect(screen.getByText('Total Income')).toBeInTheDocument();
    expect(screen.getByTestId('category-donut-chart-stub')).toBeInTheDocument();
    expect(screen.queryByTestId('transaction-list-stub')).not.toBeInTheDocument();
    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
  });
});
