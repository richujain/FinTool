import { render, screen, fireEvent } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary';

function Bomb() {
  throw new Error('boom');
}

test('renders children normally when no error occurs', () => {
  render(
    <ErrorBoundary>
      <div>All good</div>
    </ErrorBoundary>
  );
  expect(screen.getByText('All good')).toBeInTheDocument();
});

test('renders the fallback UI when a descendant throws during render', () => {
  const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

  render(
    <ErrorBoundary>
      <Bomb />
    </ErrorBoundary>
  );

  expect(screen.getByText('Something went sideways')).toBeInTheDocument();
  expect(screen.getByText(/This page hit a snag/)).toBeInTheDocument();
  expect(screen.getByText('Reload page')).toBeInTheDocument();
  expect(consoleSpy).toHaveBeenCalled(); // componentDidCatch logged it

  consoleSpy.mockRestore();
});

test('Reload page button calls window.location.reload', () => {
  const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const reloadMock = jest.fn();
  const originalLocation = window.location;
  delete window.location;
  window.location = { ...originalLocation, reload: reloadMock };

  render(
    <ErrorBoundary>
      <Bomb />
    </ErrorBoundary>
  );
  fireEvent.click(screen.getByText('Reload page'));

  expect(reloadMock).toHaveBeenCalledTimes(1);

  window.location = originalLocation;
  consoleSpy.mockRestore();
});
