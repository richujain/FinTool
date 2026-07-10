import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BottomNav } from './BottomNav';

jest.mock('../../context/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: () => {} }),
}));

const mockUseAuth = jest.fn();
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

function renderBottomNav() {
  return render(
    <MemoryRouter>
      <BottomNav />
    </MemoryRouter>
  );
}

describe('BottomNav', () => {
  test('owner (isReadOnly=false) sees every nav item regardless of permissions', () => {
    mockUseAuth.mockReturnValue({
      isReadOnly: false,
      permissions: { dashboard: true, bills: false, portfolio: true, transactions: true },
    });

    renderBottomNav();

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Bills')).toBeInTheDocument();
    expect(screen.getByText('Portfolio')).toBeInTheDocument();
    expect(screen.getByText('Vault')).toBeInTheDocument();
  });

  test('dependent (isReadOnly=true) with bills:false hides Bills but shows Dashboard/Portfolio/Vault', () => {
    mockUseAuth.mockReturnValue({
      isReadOnly: true,
      permissions: { dashboard: true, bills: false, portfolio: true, transactions: true },
    });

    renderBottomNav();

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Portfolio')).toBeInTheDocument();
    expect(screen.getByText('Vault')).toBeInTheDocument();
    expect(screen.queryByText('Bills')).not.toBeInTheDocument();
  });
});
