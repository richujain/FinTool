import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { UpdatePriceModal } from './UpdatePriceModal';

const mockUseAuth = jest.fn();
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockAddToast = jest.fn();
jest.mock('../../context/ToastContext', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}));

// Automock — no factory. Every named export of ../../lib/db becomes jest.fn().
jest.mock('../../lib/db');
const db = require('../../lib/db');

const asset = { id: 'asset-1', name: 'Apple Inc.', ticker: 'AAPL' };

beforeEach(() => {
  mockAddToast.mockClear();
  // MUST be reinstalled here every test — CRA's resetMocks:true wipes
  // automocked implementations before EVERY test (Phase 9/10 verified pitfall).
  db.addAssetPriceHistory.mockResolvedValue(undefined);
  db.updateAsset.mockResolvedValue(undefined);
  mockUseAuth.mockReturnValue({ currentUser: { uid: 'u1' } });
});

test('happy path: submitting a new value logs price history, updates the asset, and closes', async () => {
  const onClose = jest.fn();
  render(<UpdatePriceModal isOpen={true} onClose={onClose} asset={asset} />);

  fireEvent.change(screen.getByLabelText('New Value'), { target: { value: '175.50' } });
  fireEvent.click(screen.getByRole('button', { name: 'Update Price' }));

  await waitFor(() => expect(db.addAssetPriceHistory).toHaveBeenCalledWith(
    'asset-1', '175.50', expect.any(String), 'u1'
  ));
  expect(db.updateAsset).toHaveBeenCalledWith('asset-1', { currentValue: 175.5 });
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
});

test('failure path: addAssetPriceHistory rejecting shows a toast, not inline error, and does not close', async () => {
  const onClose = jest.fn();
  db.addAssetPriceHistory.mockRejectedValue(new Error('write failed'));
  render(<UpdatePriceModal isOpen={true} onClose={onClose} asset={asset} />);

  fireEvent.change(screen.getByLabelText('New Value'), { target: { value: '175.50' } });
  fireEvent.click(screen.getByRole('button', { name: 'Update Price' }));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to update price.', duration: 4000 })
  ));
  expect(screen.queryByText(/Failed to update price: /)).not.toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
});
