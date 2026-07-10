import { render, screen } from '@testing-library/react';
import AccessRestricted from './AccessRestricted';

describe('AccessRestricted', () => {
  test('renders default message when no message prop given', () => {
    render(<AccessRestricted />);
    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(
      screen.getByText("The account owner hasn't shared this page with you. Ask them to update your access in Family Access.")
    ).toBeInTheDocument();
  });

  test('renders custom message when message prop given', () => {
    render(<AccessRestricted message="Custom restriction message" />);
    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.getByText('Custom restriction message')).toBeInTheDocument();
  });
});
