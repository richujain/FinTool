import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LegacyCheckupBanner, { getLatestVaultUpdate } from './LegacyCheckupBanner';

const mockUseAuth = jest.fn();
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseVault = jest.fn();
jest.mock('../../context/VaultContext', () => ({
  useVault: () => mockUseVault(),
}));

function ts(date) {
  return { toDate: () => date };
}

function monthsAgo(n) {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  return d;
}

function renderBanner() {
  return render(
    <MemoryRouter>
      <LegacyCheckupBanner />
    </MemoryRouter>
  );
}

describe('getLatestVaultUpdate', () => {
  test('returns null when no policies and no legacy notes', () => {
    expect(getLatestVaultUpdate([], [])).toBeNull();
  });

  test('picks the maximum updatedAt across combined policies + legacyNotes arrays', () => {
    const older = monthsAgo(10);
    const newer = monthsAgo(2);
    const policies = [{ id: 'p1', updatedAt: ts(older) }];
    const legacyNotes = [{ id: 'n1', updatedAt: ts(newer) }];
    expect(getLatestVaultUpdate(policies, legacyNotes)).toEqual(newer);
  });

  test('skips entries whose updatedAt is missing/null rather than throwing', () => {
    const newer = monthsAgo(3);
    const policies = [{ id: 'p1', updatedAt: null }, { id: 'p2', updatedAt: ts(newer) }];
    expect(() => getLatestVaultUpdate(policies, [])).not.toThrow();
    expect(getLatestVaultUpdate(policies, [])).toEqual(newer);
  });
});

describe('LegacyCheckupBanner', () => {
  test('renders the heading when isReadOnly=false, latest update is 12+ months ago, and not dismissed', () => {
    mockUseAuth.mockReturnValue({ isReadOnly: false });
    mockUseVault.mockReturnValue({ policies: [{ id: 'p1', updatedAt: ts(monthsAgo(13)) }], legacyNotes: [] });
    renderBanner();
    expect(screen.getByText('Time for a Legacy Checkup')).toBeInTheDocument();
  });

  test('renders nothing when isReadOnly=true, regardless of staleness (D-10)', () => {
    mockUseAuth.mockReturnValue({ isReadOnly: true });
    mockUseVault.mockReturnValue({ policies: [{ id: 'p1', updatedAt: ts(monthsAgo(24)) }], legacyNotes: [] });
    const { container } = renderBanner();
    expect(container).toBeEmptyDOMElement();
  });

  test('renders nothing when the latest update is less than 12 months ago', () => {
    mockUseAuth.mockReturnValue({ isReadOnly: false });
    mockUseVault.mockReturnValue({ policies: [{ id: 'p1', updatedAt: ts(monthsAgo(3)) }], legacyNotes: [] });
    const { container } = renderBanner();
    expect(container).toBeEmptyDOMElement();
  });

  test('renders nothing when policies=[] and legacyNotes=[] (no vault data yet)', () => {
    mockUseAuth.mockReturnValue({ isReadOnly: false });
    mockUseVault.mockReturnValue({ policies: [], legacyNotes: [] });
    const { container } = renderBanner();
    expect(container).toBeEmptyDOMElement();
  });

  test('clicking the dismiss (X) button hides the banner for the rest of the render session', () => {
    mockUseAuth.mockReturnValue({ isReadOnly: false });
    mockUseVault.mockReturnValue({ policies: [{ id: 'p1', updatedAt: ts(monthsAgo(15)) }], legacyNotes: [] });
    renderBanner();
    expect(screen.getByText('Time for a Legacy Checkup')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/dismiss/i));
    expect(screen.queryByText('Time for a Legacy Checkup')).not.toBeInTheDocument();
  });
});
