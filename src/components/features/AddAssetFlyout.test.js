import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AddAssetFlyout from './AddAssetFlyout';

const mockUseAuth = jest.fn();
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseFinance = jest.fn();
jest.mock('../../context/FinanceContext', () => ({
  useFinance: () => mockUseFinance(),
}));

// Automock — no factory. Every named export of ../../lib/db becomes jest.fn().
jest.mock('../../lib/db');
const db = require('../../lib/db');

beforeEach(() => {
  db.addAsset.mockResolvedValue('new-asset-id');
  db.addAssetPriceHistory.mockResolvedValue(undefined);
  db.updateAsset.mockResolvedValue(undefined);
  db.updateAssetHistory.mockResolvedValue(undefined);
  mockUseAuth.mockReturnValue({ currentUser: { uid: 'u1' } });
});

test('add asset — no currentValue provided: currentValue defaults to initialValue', async () => {
  mockUseFinance.mockReturnValue({ assetHistory: [] });
  render(<AddAssetFlyout />);
  fireEvent.click(screen.getByText('Add Asset'));

  fireEvent.change(screen.getByLabelText('Asset Name'), { target: { value: 'Apple Inc.' } });
  fireEvent.change(screen.getByLabelText('Initial Bought Price'), { target: { value: '100' } });
  fireEvent.change(screen.getByLabelText('Date Purchased'), { target: { value: '2026-01-01' } });

  fireEvent.click(screen.getByText('Save Asset'));

  await waitFor(() => expect(db.addAsset).toHaveBeenCalledWith({
    uid: 'u1',
    name: 'Apple Inc.',
    ticker: '',
    category: 'Stocks',
  }));
  expect(db.addAssetPriceHistory).toHaveBeenCalledTimes(1);
  expect(db.addAssetPriceHistory).toHaveBeenCalledWith('new-asset-id', '100', '2026-01-01', 'u1');
  expect(db.updateAsset).toHaveBeenCalledWith('new-asset-id', { currentValue: 100 });
});

test('add asset — currentValue differs from initialValue: logs a second price-history entry for today', async () => {
  mockUseFinance.mockReturnValue({ assetHistory: [] });
  render(<AddAssetFlyout />);
  fireEvent.click(screen.getByText('Add Asset'));

  fireEvent.change(screen.getByLabelText('Asset Name'), { target: { value: 'Apple Inc.' } });
  fireEvent.change(screen.getByLabelText('Initial Bought Price'), { target: { value: '100' } });
  fireEvent.change(screen.getByLabelText('Date Purchased'), { target: { value: '2026-01-01' } });
  fireEvent.change(screen.getByLabelText('Current Value (Optional)'), { target: { value: '150' } });

  fireEvent.click(screen.getByText('Save Asset'));

  await waitFor(() => expect(db.addAssetPriceHistory).toHaveBeenCalledTimes(2));
  expect(db.updateAsset).toHaveBeenCalledWith('new-asset-id', { currentValue: 150 });
});

test('add asset — ticker is uppercased before being sent to addAsset', async () => {
  mockUseFinance.mockReturnValue({ assetHistory: [] });
  render(<AddAssetFlyout />);
  fireEvent.click(screen.getByText('Add Asset'));

  fireEvent.change(screen.getByLabelText('Asset Name'), { target: { value: 'Apple Inc.' } });
  fireEvent.change(screen.getByLabelText('Ticker / Symbol (Optional)'), { target: { value: 'aapl' } });
  fireEvent.change(screen.getByLabelText('Initial Bought Price'), { target: { value: '100' } });
  fireEvent.change(screen.getByLabelText('Date Purchased'), { target: { value: '2026-01-01' } });

  fireEvent.click(screen.getByText('Save Asset'));

  await waitFor(() => expect(db.addAsset).toHaveBeenCalledWith(expect.objectContaining({ ticker: 'AAPL' })));
});

test('add-mode submit guard blocks submission without initialValue', async () => {
  mockUseFinance.mockReturnValue({ assetHistory: [] });
  render(<AddAssetFlyout />);
  fireEvent.click(screen.getByText('Add Asset'));

  fireEvent.change(screen.getByLabelText('Asset Name'), { target: { value: 'Apple Inc.' } });
  // Initial Bought Price intentionally left empty.

  fireEvent.click(screen.getByText('Save Asset'));

  // Give any (incorrectly) triggered async submit handler a tick to resolve.
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(db.addAsset).not.toHaveBeenCalled();
});
