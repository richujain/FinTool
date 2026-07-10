import { render, screen } from '@testing-library/react';
import App from './App';

beforeAll(() => {
  window.matchMedia = window.matchMedia || function (query) {
    return {
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    };
  };
});

jest.mock('./context/AuthContext', () => ({
  useAuth: () => ({ currentUser: null }),
  AuthProvider: ({ children }) => children,
}));

test('unauthenticated session redirects to the Login page (welcome back heading)', () => {
  render(<App />);
  const heading = screen.getByText(/welcome back/i);
  expect(heading).toBeInTheDocument();
});
