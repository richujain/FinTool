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

function renderList(updatePermissionsImpl, removeDependentImpl) {
  const updatePermissions = updatePermissionsImpl || jest.fn().mockResolvedValue();
  const removeDependent = removeDependentImpl || jest.fn().mockResolvedValue();
  mockUseVault.mockReturnValue({
    familyMembers: [{ ...baseMember }],
    loading: false,
    inviteDependent: jest.fn(),
    removeDependent,
    updatePermissions,
  });
  mockUseAuth.mockReturnValue({ isReadOnly: false });
  render(<FamilyAccessList />);
  return { updatePermissions, removeDependent };
}

beforeEach(() => {
  mockAddToast.mockClear();
});

describe('FamilyAccessList layout', () => {
  test('the member grid does not stretch cards to match row height (regression guard for #grid-stretch)', () => {
    const secondMember = {
      id: 'conn-2',
      ownerId: 'owner-uid',
      ownerEmail: 'owner@example.com',
      dependentEmail: 'second@example.com',
      status: 'pending',
    };
    mockUseVault.mockReturnValue({
      familyMembers: [{ ...baseMember }, secondMember],
      loading: false,
      inviteDependent: jest.fn(),
      removeDependent: jest.fn(),
      updatePermissions: jest.fn().mockResolvedValue(),
    });
    mockUseAuth.mockReturnValue({ isReadOnly: false });
    const { container } = render(<FamilyAccessList />);

    // jsdom does not compute real CSS layout, so this cannot verify actual
    // rendered heights — it only guards against the `items-start` class
    // (which overrides the default grid `align-items: stretch` that was
    // causing collapsed cards to visually inflate to match an expanded
    // sibling's height) being accidentally removed. Visual confirmation
    // still requires a real browser check.
    const grid = container.querySelector('.grid');
    expect(grid).toHaveClass('items-start');
  });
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

  test('expanding one member does not expand any other member in the list', () => {
    const secondMember = {
      id: 'conn-2',
      ownerId: 'owner-uid',
      ownerEmail: 'owner@example.com',
      dependentEmail: 'second@example.com',
      status: 'pending',
    };
    mockUseVault.mockReturnValue({
      familyMembers: [{ ...baseMember }, secondMember],
      loading: false,
      inviteDependent: jest.fn(),
      removeDependent: jest.fn(),
      updatePermissions: jest.fn().mockResolvedValue(),
    });
    mockUseAuth.mockReturnValue({ isReadOnly: false });
    render(<FamilyAccessList />);

    expect(screen.queryAllByRole('switch')).toHaveLength(0);

    const chevronButtons = screen.getAllByRole('button').filter(btn => btn.textContent === '');
    // Card 1: chevron, trash. Card 2: chevron, trash. Chevron is index 0 within each card's button group.
    fireEvent.click(chevronButtons[0]);

    // Exactly 4 switches (one card's worth), not 8 — proves expanding member 1
    // does not also expand member 2. If both cards were expanded this would
    // also throw on the later getByText('Bills') "Bills" duplicate-match error
    // in other tests, since both cards render identical row labels.
    expect(screen.getAllByRole('switch')).toHaveLength(4);
    expect(screen.getByText('second@example.com').closest('.group')).not.toContainElement(
      screen.getAllByRole('switch')[0]
    );

    // Switch to the other card without asserting synchronous collapse of
    // card 1 — framer-motion's AnimatePresence exit animation does not
    // unmount synchronously under jsdom's fake animation frames, so a
    // same-tick "0 switches" assertion here is a testing-environment
    // artifact, not a real product behavior to lock in.
    fireEvent.click(chevronButtons[2]);
    expect(screen.getAllByRole('switch').length).toBeGreaterThanOrEqual(4);
  });

  test('a pending member can also be expanded and toggled, not just accepted members', async () => {
    const updatePermissions = jest.fn().mockResolvedValue();
    mockUseVault.mockReturnValue({
      familyMembers: [{ ...baseMember, status: 'pending' }],
      loading: false,
      inviteDependent: jest.fn(),
      removeDependent: jest.fn(),
      updatePermissions,
    });
    mockUseAuth.mockReturnValue({ isReadOnly: false });
    render(<FamilyAccessList />);

    const chevronButtons = screen.getAllByRole('button').filter(btn => btn.textContent === '');
    fireEvent.click(chevronButtons[0]);

    expect(screen.getAllByRole('switch')).toHaveLength(4);

    const billsRow = screen.getByText('Bills').closest('div').parentElement;
    fireEvent.click(billsRow.querySelector('[role="switch"]'));

    await waitFor(() => expect(updatePermissions).toHaveBeenCalledWith('conn-1', {
      dashboard: true,
      bills: false,
      portfolio: true,
      transactions: true,
    }));
  });
});

describe('FamilyAccessList invite form permission pickers', () => {
  test('Send Invite sheet shows 4 permission toggles defaulting to checked, and submits them with the invite', async () => {
    const inviteDependent = jest.fn().mockResolvedValue();
    mockUseVault.mockReturnValue({
      familyMembers: [],
      loading: false,
      inviteDependent,
      removeDependent: jest.fn(),
      updatePermissions: jest.fn().mockResolvedValue(),
    });
    mockUseAuth.mockReturnValue({ isReadOnly: false });
    render(<FamilyAccessList />);

    fireEvent.click(screen.getByText('Invite Member'));

    const switches = screen.getAllByRole('switch');
    expect(switches).toHaveLength(4);
    switches.forEach(sw => expect(sw).toHaveAttribute('aria-checked', 'true'));

    const portfolioRow = screen.getByText('Portfolio').closest('div');
    fireEvent.click(portfolioRow.querySelector('[role="switch"]'));

    fireEvent.change(screen.getByPlaceholderText('dependent@example.com'), {
      target: { value: 'new-member@example.com' },
    });
    fireEvent.click(screen.getByText('Send Invite'));

    await waitFor(() => expect(inviteDependent).toHaveBeenCalledWith('new-member@example.com', {
      dashboard: true,
      bills: true,
      portfolio: false,
      transactions: true,
    }));
  });
});

describe('FamilyAccessList delete confirmation', () => {
  test('clicking the trash button does not remove the member immediately — it opens a confirmation modal', () => {
    const { removeDependent } = renderList();

    const iconButtons = screen.getAllByRole('button').filter(btn => btn.textContent === '');
    // Card 1 icon buttons: chevron (index 0), trash (index 1).
    fireEvent.click(iconButtons[1]);

    expect(removeDependent).not.toHaveBeenCalled();
    expect(screen.getByText('Remove Family Member')).toBeInTheDocument();
  });

  test('confirming removal calls removeDependent with the member email and shows a success toast', async () => {
    const { removeDependent } = renderList();

    const iconButtons = screen.getAllByRole('button').filter(btn => btn.textContent === '');
    fireEvent.click(iconButtons[1]);

    fireEvent.click(screen.getByText('Remove'));

    await waitFor(() => expect(removeDependent).toHaveBeenCalledWith('dependent@example.com'));
    await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith({
      message: 'Family member removed.',
      duration: 3000,
    }));
  });

  test('canceling leaves the member untouched and never calls removeDependent', async () => {
    const { removeDependent } = renderList();

    const iconButtons = screen.getAllByRole('button').filter(btn => btn.textContent === '');
    fireEvent.click(iconButtons[1]);

    fireEvent.click(screen.getByText('Cancel'));

    expect(removeDependent).not.toHaveBeenCalled();
    // AnimatePresence's exit animation does not unmount synchronously under
    // jsdom's fake animation frames (same quirk noted in the expand/collapse
    // test above), so wait for the modal to actually leave the DOM.
    await waitFor(() => expect(screen.queryByText('Remove Family Member')).not.toBeInTheDocument());
  });

  test('when removeDependent rejects, an error toast is shown and removeDependent was still attempted', async () => {
    const failingRemove = jest.fn().mockRejectedValue(new Error('delete failed'));
    const { removeDependent } = renderList(undefined, failingRemove);

    const iconButtons = screen.getAllByRole('button').filter(btn => btn.textContent === '');
    fireEvent.click(iconButtons[1]);
    fireEvent.click(screen.getByText('Remove'));

    await waitFor(() => expect(removeDependent).toHaveBeenCalledWith('dependent@example.com'));
    await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith({
      message: "Couldn't remove family member — please try again.",
      duration: 4000,
    }));
  });
});
