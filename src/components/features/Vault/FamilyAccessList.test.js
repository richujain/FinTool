import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FamilyAccessList from './FamilyAccessList';

const mockUseAuth = jest.fn();
jest.mock('../../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseVault = jest.fn();
jest.mock('../../../context/VaultContext', () => ({
  useVault: () => mockUseVault(),
}));

const mockAddToast = jest.fn();
jest.mock('../../../context/ToastContext', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}));

const baseMember = {
  id: 'conn-1',
  ownerId: 'owner-uid',
  ownerEmail: 'owner@example.com',
  dependentEmail: 'dependent@example.com',
  status: 'accepted',
};

function renderList(updatePermissionsImpl) {
  const updatePermissions = updatePermissionsImpl || jest.fn().mockResolvedValue();
  mockUseVault.mockReturnValue({
    familyMembers: [{ ...baseMember }],
    loading: false,
    inviteDependent: jest.fn(),
    removeDependent: jest.fn(),
    updatePermissions,
  });
  mockUseAuth.mockReturnValue({ isReadOnly: false });
  render(<FamilyAccessList />);
  return { updatePermissions };
}

beforeEach(() => {
  mockAddToast.mockClear();
});

describe('FamilyAccessList permission toggles', () => {
  test('clicking the chevron reveals exactly 4 rows labeled Dashboard/Bills/Portfolio/Transactions', () => {
    renderList();

    const chevronButtons = screen.getAllByRole('button').filter(btn => btn.textContent === '');
    fireEvent.click(chevronButtons[0]);

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Bills')).toBeInTheDocument();
    expect(screen.getByText('Portfolio')).toBeInTheDocument();
    expect(screen.getByText('Transactions')).toBeInTheDocument();
    expect(screen.getAllByRole('switch')).toHaveLength(4);
  });

  test('when member.permissions is undefined, all 4 switches render checked (D-04 default)', () => {
    mockUseVault.mockReturnValue({
      familyMembers: [{ ...baseMember, permissions: undefined }],
      loading: false,
      inviteDependent: jest.fn(),
      removeDependent: jest.fn(),
      updatePermissions: jest.fn().mockResolvedValue(),
    });
    mockUseAuth.mockReturnValue({ isReadOnly: false });
    render(<FamilyAccessList />);

    const chevronButtons = screen.getAllByRole('button').filter(btn => btn.textContent === '');
    fireEvent.click(chevronButtons[0]);

    const switches = screen.getAllByRole('switch');
    expect(switches).toHaveLength(4);
    switches.forEach(sw => expect(sw).toHaveAttribute('aria-checked', 'true'));
  });

  test('toggling one switch calls updatePermissions with the member id and a patch containing the flipped boolean plus the other 3 keys unchanged', async () => {
    const { updatePermissions } = renderList();

    const chevronButtons = screen.getAllByRole('button').filter(btn => btn.textContent === '');
    fireEvent.click(chevronButtons[0]);

    const billsRow = screen.getByText('Bills').closest('div').parentElement;
    const billsSwitch = billsRow.querySelector('[role="switch"]');
    fireEvent.click(billsSwitch);

    await waitFor(() => expect(updatePermissions).toHaveBeenCalledWith('conn-1', {
      dashboard: true,
      bills: false,
      portfolio: true,
      transactions: true,
    }));
  });

  test('when updatePermissions rejects, addToast is called with an error message', async () => {
    const failingUpdate = jest.fn().mockRejectedValue(new Error('write failed'));
    renderList(failingUpdate);

    const chevronButtons = screen.getAllByRole('button').filter(btn => btn.textContent === '');
    fireEvent.click(chevronButtons[0]);

    const switches = screen.getAllByRole('switch');
    fireEvent.click(switches[0]);

    await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith({
      message: "Couldn't update access — please try again.",
    }));
  });
});
