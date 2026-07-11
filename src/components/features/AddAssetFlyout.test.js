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

const mockAddToast = jest.fn();
jest.mock('../../context/ToastContext', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}));

// Automock — no factory. Every named export of ../../lib/db becomes jest.fn().
jest.mock('../../lib/db');
const db = require('../../lib/db');

beforeEach(() => {
  mockAddToast.mockClear();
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

describe('edit-mode', () => {
  const initialAsset = { id: 'asset-1', name: 'Apple Inc.', ticker: 'AAPL', category: 'Stocks', currentValue: 150 };
  const assetHistory = [{ id: 'hist-1', assetId: 'asset-1', value: 100, date: '2026-01-01' }];

  test('happy path: pre-fills from initialAsset/first history entry and calls updateAsset + updateAssetHistory', async () => {
    mockUseFinance.mockReturnValue({ assetHistory });
    render(<AddAssetFlyout initialAsset={initialAsset} open={true} onOpenChange={jest.fn()} />);

    expect(screen.getByLabelText('Asset Name')).toHaveValue('Apple Inc.');
    expect(screen.getByLabelText('Initial Bought Price')).toHaveValue(100);

    fireEvent.click(screen.getByText('Update Asset'));

    await waitFor(() => expect(db.updateAsset).toHaveBeenCalledWith('asset-1', expect.objectContaining({
      name: 'Apple Inc.',
      ticker: 'AAPL',
      category: 'Stocks',
      currentValue: expect.any(Number),
    })));
    expect(db.updateAssetHistory).toHaveBeenCalledWith('hist-1', expect.objectContaining({
      value: 100,
      date: '2026-01-01',
    }));
  });

  test('currentValue differs from last recorded value: logs a new price-history entry for today', async () => {
    mockUseFinance.mockReturnValue({ assetHistory });
    render(<AddAssetFlyout initialAsset={initialAsset} open={true} onOpenChange={jest.fn()} />);

    fireEvent.change(screen.getByLabelText('Current Value (Optional)'), { target: { value: '200' } });
    fireEvent.click(screen.getByText('Update Asset'));

    await waitFor(() => expect(db.addAssetPriceHistory).toHaveBeenCalled());
  });

  test('currentValue unchanged from last recorded value (dedup guard): no extra price-history write', async () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const dedupHistory = [
      { id: 'hist-1', assetId: 'asset-1', value: 100, date: '2026-01-01' },
      { id: 'hist-2', assetId: 'asset-1', value: 175, date: todayStr },
    ];
    mockUseFinance.mockReturnValue({ assetHistory: dedupHistory });
    render(<AddAssetFlyout initialAsset={initialAsset} open={true} onOpenChange={jest.fn()} />);

    fireEvent.change(screen.getByLabelText('Current Value (Optional)'), { target: { value: '175' } });
    fireEvent.click(screen.getByText('Update Asset'));

    await waitFor(() => expect(db.updateAsset).toHaveBeenCalled());
    expect(db.addAssetPriceHistory).not.toHaveBeenCalled();
  });

  test("submit guard only requires name + category, unlike add-mode's initialValue/purchaseDate requirement", async () => {
    const assetWithoutHistory = { id: 'asset-2', name: 'Bare Asset', ticker: '', category: 'Bonds' };
    mockUseFinance.mockReturnValue({ assetHistory: [] });
    render(<AddAssetFlyout initialAsset={assetWithoutHistory} open={true} onOpenChange={jest.fn()} />);

    fireEvent.click(screen.getByText('Update Asset'));

    await waitFor(() => expect(db.updateAsset).toHaveBeenCalled());
  });
});

test('failure path: db rejection shows a toast, not an inline error', async () => {
  const initialAsset = { id: 'asset-1', name: 'Apple Inc.', ticker: 'AAPL', category: 'Stocks', currentValue: 150 };
  const assetHistory = [{ id: 'hist-1', assetId: 'asset-1', value: 100, date: '2026-01-01' }];
  mockUseFinance.mockReturnValue({ assetHistory });
  db.updateAsset.mockRejectedValueOnce(new Error('network fail'));

  render(<AddAssetFlyout initialAsset={initialAsset} open={true} onOpenChange={jest.fn()} />);
  fireEvent.click(screen.getByText('Update Asset'));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to save asset.', duration: 4000 })
  ));
  expect(screen.queryByText(/Failed to save asset: network fail/)).not.toBeInTheDocument();
});
