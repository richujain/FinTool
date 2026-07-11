import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Login from './Login';

const mockUseAuth = jest.fn();
jest.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockAddToast = jest.fn();
jest.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}));

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const mockLogin = jest.fn();
const mockGoogleSignIn = jest.fn();

beforeEach(() => {
  mockAddToast.mockClear();
  mockNavigate.mockClear();
  mockLogin.mockReset();
  mockGoogleSignIn.mockReset();

  mockUseAuth.mockReturnValue({
    currentUser: null,
    login: mockLogin,
    googleSignIn: mockGoogleSignIn,
  });
});

function renderLogin() {
  return render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  );
}

test('renders the Welcome back heading without crashing', () => {
  renderLogin();

  expect(screen.getByText('Welcome back')).toBeInTheDocument();
});

test('handleSubmit failure: shows a toast, no raw error.message leaked', async () => {
  mockLogin.mockRejectedValueOnce(new Error('invalid credentials'));
  renderLogin();

  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'user@test.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to sign in.', duration: 4000 })
  ));

  expect(screen.queryByText(/invalid credentials/)).not.toBeInTheDocument();
});

test('handleGoogleSignIn failure: shows a toast, no raw error.message leaked', async () => {
  mockGoogleSignIn.mockRejectedValueOnce(new Error('popup closed'));
  renderLogin();

  fireEvent.click(screen.getByText('Continue with Google'));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to sign in with Google.', duration: 4000 })
  ));

  expect(screen.queryByText(/popup closed/)).not.toBeInTheDocument();
});
