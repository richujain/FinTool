import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Register from './Register';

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

const mockRegister = jest.fn();
const mockGoogleSignIn = jest.fn();

beforeEach(() => {
  mockAddToast.mockClear();
  mockNavigate.mockClear();
  mockRegister.mockReset();
  mockGoogleSignIn.mockReset();

  mockUseAuth.mockReturnValue({
    currentUser: null,
    register: mockRegister,
    googleSignIn: mockGoogleSignIn,
  });
});

function renderRegister() {
  return render(
    <MemoryRouter>
      <Register />
    </MemoryRouter>
  );
}

test('renders the Create account heading without crashing', () => {
  renderRegister();

  expect(screen.getByText('Create account')).toBeInTheDocument();
});

test('password-length validation: stays inline, does not call addToast or register', async () => {
  renderRegister();

  fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Jane Doe' } });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'jane@test.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

  expect(screen.getByText('Password must be at least 6 characters.')).toBeInTheDocument();
  expect(mockAddToast).not.toHaveBeenCalled();
  expect(mockRegister).not.toHaveBeenCalled();
});

test('handleSubmit failure: shows a toast, no raw error.message leaked', async () => {
  mockRegister.mockRejectedValueOnce(new Error('email already in use'));
  renderRegister();

  fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Jane Doe' } });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'jane@test.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign Up' }));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to create an account.', duration: 4000 })
  ));

  expect(screen.queryByText(/email already in use/)).not.toBeInTheDocument();
});

test('handleGoogleSignIn failure: shows a toast, no raw error.message leaked', async () => {
  mockGoogleSignIn.mockRejectedValueOnce(new Error('popup closed'));
  renderRegister();

  fireEvent.click(screen.getByText('Continue with Google'));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to sign in with Google.', duration: 4000 })
  ));

  expect(screen.queryByText(/popup closed/)).not.toBeInTheDocument();
});
