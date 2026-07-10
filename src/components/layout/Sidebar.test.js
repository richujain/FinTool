import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Sidebar } from './Sidebar';

jest.mock('../../context/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: () => {} }),
}));

const mockUseAuth = jest.fn();
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

function renderSidebar() {
  return render(
    <MemoryRouter>
      <Sidebar />
    </MemoryRouter>
  );
}

describe('Sidebar', () => {
  test('owner (isReadOnly=false) sees every nav item regardless of permissions', () => {
    mockUseAuth.mockReturnValue({
      logout: () => {},
      currentUser: { uid: 'owner-uid' },
      activeUid: 'owner-uid',
      switchProfile: () => {},
      availableProfiles: [],
      isReadOnly: false,
      permissions: { dashboard: true, bills: false, portfolio: true, transactions: true },
    });

    renderSidebar();

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Bills')).toBeInTheDocument();
    expect(screen.getByText('Portfolio')).toBeInTheDocument();
    expect(screen.getByText('Vault')).toBeInTheDocument();
  });

  test('dependent (isReadOnly=true) with bills:false hides Bills but shows Dashboard/Portfolio/Vault', () => {
    mockUseAuth.mockReturnValue({
      logout: () => {},
      currentUser: { uid: 'dependent-uid' },
      activeUid: 'owner-uid',
      switchProfile: () => {},
      availableProfiles: [],
      isReadOnly: true,
      permissions: { dashboard: true, bills: false, portfolio: true, transactions: true },
    });

    renderSidebar();

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Portfolio')).toBeInTheDocument();
    expect(screen.getByText('Vault')).toBeInTheDocument();
    expect(screen.queryByText('Bills')).not.toBeInTheDocument();
  });
});
