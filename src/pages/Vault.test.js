import { render, screen } from '@testing-library/react';
import Vault from './Vault';

const mockUseAuth = jest.fn();
jest.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock('../components/features/Vault/LifeInsuranceList', () => () => <div data-testid="life-insurance-stub" />);
jest.mock('../components/features/Vault/LegacyNotesList', () => () => <div data-testid="legacy-notes-stub" />);
jest.mock('../components/features/Vault/AssetDirectory', () => () => <div data-testid="asset-directory-stub" />);
jest.mock('../components/features/Vault/FamilyAccessList', () => () => <div data-testid="family-access-stub" />);
jest.mock('../components/features/LegacyCheckupBanner', () => () => <div data-testid="banner-mock">banner</div>);

describe('Vault', () => {
  test('renders LegacyCheckupBanner exactly once, positioned before the tab-list buttons', () => {
    mockUseAuth.mockReturnValue({ isReadOnly: false });

    render(<Vault />);

    const banners = screen.getAllByTestId('banner-mock');
    expect(banners).toHaveLength(1);

    const tabButton = screen.getByRole('button', { name: /Life Insurance/i });

    // DOCUMENT_POSITION_FOLLOWING (4) means tabButton comes after banner in DOM order
    // eslint-disable-next-line no-bitwise
    expect(banners[0].compareDocumentPosition(tabButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
