import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Settings from './Settings';

const mockUseAuth = jest.fn();
jest.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseAppContext = jest.fn();
jest.mock('../context/AppContext', () => ({
  useAppContext: () => mockUseAppContext(),
}));

const mockUseTheme = jest.fn();
jest.mock('../context/ThemeContext', () => ({
  useTheme: () => mockUseTheme(),
}));

const mockUseVault = jest.fn();
jest.mock('../context/VaultContext', () => ({
  useVault: () => mockUseVault(),
}));

const mockAddToast = jest.fn();
jest.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}));

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

const mockLogout = jest.fn();
const mockUpdateUserProfile = jest.fn();
const mockUpdateUserPassword = jest.fn();
const mockDeleteUserAccount = jest.fn();

const DEFAULT_AUTH = {
  currentUser: { uid: 'u1', email: 'user@test.com', displayName: 'Test User' },
  isReadOnly: true,
  logout: mockLogout,
  updateUserProfile: mockUpdateUserProfile,
  updateUserPassword: mockUpdateUserPassword,
  deleteUserAccount: mockDeleteUserAccount,
};

beforeEach(() => {
  mockAddToast.mockClear();
  mockNavigate.mockClear();
  mockLogout.mockReset();
  mockUpdateUserProfile.mockReset();
  mockUpdateUserPassword.mockReset();
  mockDeleteUserAccount.mockReset();

  mockUseAuth.mockReturnValue(DEFAULT_AUTH);
  mockUseAppContext.mockReturnValue({
    preferences: { currency: 'USD' },
    updatePreference: jest.fn(),
    transactions: [],
  });
  mockUseTheme.mockReturnValue({ theme: 'light', toggleTheme: jest.fn() });
  mockUseVault.mockReturnValue({ policies: [] });
});

test('renders the Settings heading without crashing', () => {
  render(<Settings />);

  expect(screen.getByText('Settings')).toBeInTheDocument();
});

test('handleLogout failure: shows a toast with the exact copy', async () => {
  mockLogout.mockRejectedValueOnce(new Error('auth error'));
  render(<Settings />);

  // "Sign Out" is also the label text next to the trigger button, so scope
  // to buttons: the trigger button opens the modal (unique button match
  // before the modal renders).
  fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));
  // Once the modal is open, both the trigger button and the modal's confirm
  // button share the "Sign Out" name — the confirm button is the last one.
  const signOutButtons = screen.getAllByRole('button', { name: 'Sign Out' });
  fireEvent.click(signOutButtons[signOutButtons.length - 1]);

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to log out.', duration: 4000 })
  ));
});

test('handleUpdateProfile failure: shows a toast with the exact copy, no raw error.message', async () => {
  mockUpdateUserProfile.mockRejectedValueOnce(new Error('profile update failed'));
  render(<Settings />);

  fireEvent.click(screen.getByText('Edit Name'));
  fireEvent.click(screen.getByText('Save Changes'));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to update profile.', duration: 4000 })
  ));
});

test('handleUpdatePassword failure: shows a toast preserving the reauth hint', async () => {
  mockUpdateUserPassword.mockRejectedValueOnce(new Error('password update failed'));
  render(<Settings />);

  fireEvent.click(screen.getByText('Update'));
  fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'newpassword123' } });
  fireEvent.click(screen.getByText('Update Password'));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to update password. Try signing out and back in.', duration: 4000 })
  ));
});

test('handleDeleteAccount failure: shows a toast preserving the reauth hint', async () => {
  mockDeleteUserAccount.mockRejectedValueOnce(new Error('delete failed'));
  render(<Settings />);

  // "Delete Account" is also the label text next to the trigger button, so
  // scope to buttons to uniquely match the trigger.
  fireEvent.click(screen.getByRole('button', { name: 'Delete Account' }));
  fireEvent.click(screen.getByText('Delete Permanently'));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to delete account. Try signing out and back in.', duration: 4000 })
  ));
});
