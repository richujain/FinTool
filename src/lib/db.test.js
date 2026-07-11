jest.mock('./firebase', () => ({ db: {}, storage: {} }));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  addDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn(),
  serverTimestamp: jest.fn(),
  runTransaction: jest.fn(),
}));

const {
  collection, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, getDocs, serverTimestamp, runTransaction,
} = require('firebase/firestore');

const {
  getUserPreferences,
  updateUserPreferences,
  initializeDefaultsIfEmpty,
  addCategory,
  updateCategory,
  deleteCategory,
  addAccount,
  updateAccount,
  deleteAccount,
  adjustAccountBalance,
  addTransaction,
  deleteTransaction,
  updateTransaction,
  addAsset,
  updateAsset,
  deleteAsset,
  markAssetClosed,
  addAssetPriceHistory,
  updateAssetHistory,
  addRecurringBill,
  updateRecurringBill,
  deleteRecurringBill,
  addBillPayment,
} = require('./db');

let fakeStore;
let autoIdCounter;

// CRA's Jest preset sets `resetMocks: true` — every jest.fn() loses its
// mockImplementation before EACH test. Implementations MUST be reinstalled
// here, not only inside the jest.mock() factory above (that only runs once).
beforeEach(() => {
  fakeStore = new Map();
  autoIdCounter = 1;

  collection.mockImplementation((_db, path) => ({ path }));
  doc.mockImplementation((dbOrCollRef, pathSeg, id) => {
    if (typeof pathSeg === 'string' && id) {
      return { path: `${pathSeg}/${id}`, id };
    }
    // 1-arg form: doc(collectionRef) -> auto-generated id, e.g. adjustAccountBalance's newTxRef
    const collRef = dbOrCollRef;
    const newId = `auto-${autoIdCounter++}`;
    return { path: `${collRef.path}/${newId}`, id: newId };
  });
  getDoc.mockImplementation(async (ref) => {
    const data = fakeStore.get(ref.path);
    return { exists: () => data !== undefined, data: () => data, id: ref.id };
  });
  setDoc.mockImplementation(async (ref, data) => { fakeStore.set(ref.path, data); });
  addDoc.mockImplementation(async (collRef, data) => {
    const newId = `auto-${autoIdCounter++}`;
    fakeStore.set(`${collRef.path}/${newId}`, data);
    return { id: newId };
  });
  updateDoc.mockImplementation(async (ref, data) => {
    const existing = fakeStore.get(ref.path) || {};
    fakeStore.set(ref.path, { ...existing, ...data });
  });
  deleteDoc.mockImplementation(async (ref) => { fakeStore.delete(ref.path); });
  query.mockImplementation((collRef) => collRef);
  where.mockImplementation(() => {});
  getDocs.mockImplementation(async () => ({ empty: fakeStore.size === 0, docs: [] }));
  serverTimestamp.mockImplementation(() => 'MOCK_SERVER_TIMESTAMP');

  runTransaction.mockImplementation(async (_db, updateFn) => {
    const tx = {
      get: jest.fn(async (ref) => {
        const data = fakeStore.get(ref.path);
        return { exists: () => data !== undefined, data: () => data, id: ref.id };
      }),
      update: jest.fn((ref, data) => {
        const existing = fakeStore.get(ref.path) || {};
        fakeStore.set(ref.path, { ...existing, ...data });
      }),
      set: jest.fn((ref, data) => { fakeStore.set(ref.path, data); }),
      delete: jest.fn((ref) => { fakeStore.delete(ref.path); }),
    };
    return updateFn(tx); // no try/catch — must propagate thrown errors, matching real runTransaction
  });
});

describe('adjustAccountBalance', () => {
  test('oldBalance === newBalance is a no-op and never opens a transaction', async () => {
    fakeStore.set('accounts/acct-1', { currentBalance: 100 });

    await adjustAccountBalance('acct-1', 100, 100, 'u1');

    expect(runTransaction).not.toHaveBeenCalled();
    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(100);
  });

  test('a balance increase writes an income adjustment transaction and updates currentBalance to newBalance exactly', async () => {
    fakeStore.set('accounts/acct-1', { currentBalance: 100 });

    await adjustAccountBalance('acct-1', 100, 150, 'u1');

    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(150);

    const txEntries = [...fakeStore.entries()].filter(([path]) => path.startsWith('transactions/'));
    expect(txEntries).toHaveLength(1);
    const [, txData] = txEntries[0];
    expect(txData.type).toBe('income');
    expect(txData.amount).toBe(50);
    expect(txData.description).toBe('Manual Balance Adjustment');
  });

  test('a balance decrease writes an expense adjustment transaction and updates currentBalance to newBalance exactly', async () => {
    fakeStore.set('accounts/acct-1', { currentBalance: 100 });

    await adjustAccountBalance('acct-1', 100, 60, 'u1');

    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(60);

    const txEntries = [...fakeStore.entries()].filter(([path]) => path.startsWith('transactions/'));
    expect(txEntries).toHaveLength(1);
    const [, txData] = txEntries[0];
    expect(txData.type).toBe('expense');
    expect(txData.amount).toBe(40);
    expect(txData.description).toBe('Manual Balance Adjustment');
  });
});

describe('addTransaction', () => {
  test('type: expense decrements the account currentBalance by amount and writes a transaction doc with the serverTimestamp sentinel', async () => {
    fakeStore.set('accounts/acct-1', { currentBalance: 100 });

    await addTransaction({ accountId: 'acct-1', amount: 30, type: 'expense', uid: 'u1' });

    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(70);

    const txEntries = [...fakeStore.entries()].filter(([path]) => path.startsWith('transactions/'));
    expect(txEntries).toHaveLength(1);
    expect(txEntries[0][1].timestamp).toBe('MOCK_SERVER_TIMESTAMP');
  });

  test('type: income increments the account currentBalance by amount', async () => {
    fakeStore.set('accounts/acct-1', { currentBalance: 100 });

    await addTransaction({ accountId: 'acct-1', amount: 30, type: 'income', uid: 'u1' });

    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(130);
  });

  test('a missing account rejects with "Account does not exist!" and writes no transaction doc', async () => {
    await expect(
      addTransaction({ accountId: 'missing', amount: 10, type: 'expense', uid: 'u1' })
    ).rejects.toThrow('Account does not exist!');

    expect(fakeStore.size).toBe(0);
  });

  test('an account doc with no currentBalance field defaults to 0 before applying the delta', async () => {
    fakeStore.set('accounts/acct-1', {});

    await addTransaction({ accountId: 'acct-1', amount: 25, type: 'income', uid: 'u1' });

    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(25);
  });
});

describe('updateTransaction', () => {
  test('same-account branch reverts the old amount then applies the new amount in one net update', async () => {
    // Account currently reflects a $20 expense already applied: 100 - 20 = 80
    fakeStore.set('accounts/acct-1', { currentBalance: 80 });

    await updateTransaction(
      'tx-1',
      { accountId: 'acct-1', amount: 20, type: 'expense' },
      { accountId: 'acct-1', amount: 50, type: 'expense' }
    );

    // revert +20 -> 100, then apply -50 -> 50
    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(50);
  });

  test('cross-account branch reverts the old account and applies to the new account independently', async () => {
    fakeStore.set('accounts/acct-1', { currentBalance: 70 }); // already -30'd by the original tx
    fakeStore.set('accounts/acct-2', { currentBalance: 200 });

    await updateTransaction(
      'tx-1',
      { accountId: 'acct-1', amount: 30, type: 'expense' },
      { accountId: 'acct-2', amount: 30, type: 'expense' }
    );

    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(100); // reverted
    expect(fakeStore.get('accounts/acct-2').currentBalance).toBe(170); // new expense applied
  });

  test('oldAccountDoc not existing (same-account) skips the revert silently, no throw', async () => {
    await expect(
      updateTransaction(
        'tx-1',
        { accountId: 'missing', amount: 20, type: 'expense' },
        { accountId: 'missing', amount: 50, type: 'expense' }
      )
    ).resolves.not.toThrow();

    expect(fakeStore.has('accounts/missing')).toBe(false);
  });

  test('oldAccountDoc not existing (cross-account) skips the revert silently, no throw', async () => {
    fakeStore.set('accounts/acct-2', { currentBalance: 200 });

    await expect(
      updateTransaction(
        'tx-1',
        { accountId: 'missing', amount: 20, type: 'expense' },
        { accountId: 'acct-2', amount: 50, type: 'expense' }
      )
    ).resolves.not.toThrow();

    // new account still gets the new amount applied
    expect(fakeStore.get('accounts/acct-2').currentBalance).toBe(150);
  });

  test('newAccountDoc not existing (cross-account) skips applying to the new account silently, no throw', async () => {
    fakeStore.set('accounts/acct-1', { currentBalance: 70 });

    await expect(
      updateTransaction(
        'tx-1',
        { accountId: 'acct-1', amount: 30, type: 'expense' },
        { accountId: 'missing', amount: 50, type: 'expense' }
      )
    ).resolves.not.toThrow();

    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(100); // still reverted
    expect(fakeStore.has('accounts/missing')).toBe(false);
  });
});

describe('deleteTransaction', () => {
  test('reversing an expense increases the account currentBalance by amount', async () => {
    fakeStore.set('accounts/acct-1', { currentBalance: 70 });
    fakeStore.set('transactions/tx-1', { accountId: 'acct-1', amount: 30, type: 'expense' });

    await deleteTransaction('tx-1', { accountId: 'acct-1', amount: 30, type: 'expense' });

    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(100);
  });

  test('reversing an income decreases the account currentBalance by amount', async () => {
    fakeStore.set('accounts/acct-1', { currentBalance: 130 });
    fakeStore.set('transactions/tx-1', { accountId: 'acct-1', amount: 30, type: 'income' });

    await deleteTransaction('tx-1', { accountId: 'acct-1', amount: 30, type: 'income' });

    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(100);
  });

  test('a missing account skips the balance update but still deletes the transaction doc unconditionally', async () => {
    fakeStore.set('transactions/tx-1', { accountId: 'missing', amount: 30, type: 'expense' });

    await deleteTransaction('tx-1', { accountId: 'missing', amount: 30, type: 'expense' });

    expect(fakeStore.has('accounts/missing')).toBe(false);
    expect(fakeStore.has('transactions/tx-1')).toBe(false);
  });
});

describe('addCategory', () => {
  test('writes to the categories collection with the given data', async () => {
    const id = await addCategory({ name: 'Food', type: 'expense', uid: 'u1' });

    expect(collection).toHaveBeenCalledWith({}, 'categories');
    const [[, txData]] = [...fakeStore.entries()].filter(([path]) => path.startsWith('categories/'));
    expect(txData).toEqual({ name: 'Food', type: 'expense', uid: 'u1' });
    expect(typeof id).toBe('string');
  });
});

describe('updateCategory', () => {
  test('updates the categories/<id> doc with the given data', async () => {
    fakeStore.set('categories/cat-1', { name: 'Food' });

    await updateCategory('cat-1', { name: 'Groceries' });

    expect(doc).toHaveBeenCalledWith({}, 'categories', 'cat-1');
    expect(fakeStore.get('categories/cat-1')).toEqual({ name: 'Groceries' });
  });
});

describe('deleteCategory', () => {
  test('deletes the categories/<id> doc', async () => {
    fakeStore.set('categories/cat-1', { name: 'Food' });

    await deleteCategory('cat-1');

    expect(doc).toHaveBeenCalledWith({}, 'categories', 'cat-1');
    expect(fakeStore.has('categories/cat-1')).toBe(false);
  });
});

describe('addAccount', () => {
  test('writes to the accounts collection with the given data', async () => {
    const id = await addAccount({ name: 'Checking', type: 'bank', currentBalance: 100, uid: 'u1' });

    expect(collection).toHaveBeenCalledWith({}, 'accounts');
    const [[, txData]] = [...fakeStore.entries()].filter(([path]) => path.startsWith('accounts/'));
    expect(txData).toEqual({ name: 'Checking', type: 'bank', currentBalance: 100, uid: 'u1' });
    expect(typeof id).toBe('string');
  });
});

describe('updateAccount', () => {
  test('updates the accounts/<id> doc with the given data', async () => {
    fakeStore.set('accounts/acct-1', { name: 'Checking' });

    await updateAccount('acct-1', { name: 'Savings' });

    expect(doc).toHaveBeenCalledWith({}, 'accounts', 'acct-1');
    expect(fakeStore.get('accounts/acct-1')).toEqual({ name: 'Savings' });
  });
});

describe('deleteAccount', () => {
  test('deletes the accounts/<id> doc', async () => {
    fakeStore.set('accounts/acct-1', { name: 'Checking' });

    await deleteAccount('acct-1');

    expect(doc).toHaveBeenCalledWith({}, 'accounts', 'acct-1');
    expect(fakeStore.has('accounts/acct-1')).toBe(false);
  });
});

describe('addAsset', () => {
  test('writes to the assets collection, defaulting status to active and stamping createdAt', async () => {
    const id = await addAsset({ name: 'AAPL', category: 'Stocks', currentValue: 1000, uid: 'u1' });

    expect(collection).toHaveBeenCalledWith({}, 'assets');
    const [[, data]] = [...fakeStore.entries()].filter(([path]) => path.startsWith('assets/'));
    expect(data.status).toBe('active');
    expect(data.createdAt).toBe('MOCK_SERVER_TIMESTAMP');
    expect(typeof id).toBe('string');
  });

  test('preserves an explicitly provided status instead of defaulting', async () => {
    await addAsset({ name: 'AAPL', category: 'Stocks', currentValue: 1000, uid: 'u1', status: 'closed' });

    const [[, data]] = [...fakeStore.entries()].filter(([path]) => path.startsWith('assets/'));
    expect(data.status).toBe('closed');
  });
});

describe('updateAsset', () => {
  test('updates the assets/<id> doc with the given data and stamps updatedAt', async () => {
    fakeStore.set('assets/asset-1', { name: 'AAPL', currentValue: 1000 });

    await updateAsset('asset-1', { currentValue: 1200 });

    expect(doc).toHaveBeenCalledWith({}, 'assets', 'asset-1');
    const updated = fakeStore.get('assets/asset-1');
    expect(updated.currentValue).toBe(1200);
    expect(updated.updatedAt).toBe('MOCK_SERVER_TIMESTAMP');
  });
});

describe('deleteAsset', () => {
  test('deletes the assets/<id> doc', async () => {
    fakeStore.set('assets/asset-1', { name: 'AAPL' });

    await deleteAsset('asset-1');

    expect(doc).toHaveBeenCalledWith({}, 'assets', 'asset-1');
    expect(fakeStore.has('assets/asset-1')).toBe(false);
  });
});

describe('markAssetClosed', () => {
  test('sets status to closed and stamps closedAt', async () => {
    fakeStore.set('assets/asset-1', { name: 'AAPL', status: 'active' });

    await markAssetClosed('asset-1');

    expect(doc).toHaveBeenCalledWith({}, 'assets', 'asset-1');
    const updated = fakeStore.get('assets/asset-1');
    expect(updated.status).toBe('closed');
    expect(updated.closedAt).toBe('MOCK_SERVER_TIMESTAMP');
  });
});

describe('addAssetPriceHistory', () => {
  test('writes to the asset_history collection, coercing value via Number()', async () => {
    const id = await addAssetPriceHistory('asset-1', '150.5', '2026-07-01', 'u1');

    expect(collection).toHaveBeenCalledWith({}, 'asset_history');
    const [[, data]] = [...fakeStore.entries()].filter(([path]) => path.startsWith('asset_history/'));
    expect(data.value).toBe(150.5);
    expect(data.assetId).toBe('asset-1');
    expect(data.date).toBe('2026-07-01');
    expect(typeof id).toBe('string');
  });
});

describe('updateAssetHistory', () => {
  test('updates the asset_history/<id> doc with the given data', async () => {
    fakeStore.set('asset_history/hist-1', { value: 100 });

    await updateAssetHistory('hist-1', { value: 110 });

    expect(doc).toHaveBeenCalledWith({}, 'asset_history', 'hist-1');
    expect(fakeStore.get('asset_history/hist-1')).toEqual({ value: 110 });
  });
});

describe('addRecurringBill', () => {
  test('writes to the recurring_bills collection and stamps createdAt', async () => {
    const id = await addRecurringBill({ name: 'Rent', amount: 1200, uid: 'u1' });

    expect(collection).toHaveBeenCalledWith({}, 'recurring_bills');
    const [[, data]] = [...fakeStore.entries()].filter(([path]) => path.startsWith('recurring_bills/'));
    expect(data.createdAt).toBe('MOCK_SERVER_TIMESTAMP');
    expect(typeof id).toBe('string');
  });
});

describe('updateRecurringBill', () => {
  test('updates the recurring_bills/<id> doc with the given data and stamps updatedAt', async () => {
    fakeStore.set('recurring_bills/bill-1', { name: 'Rent', amount: 1200 });

    await updateRecurringBill('bill-1', { amount: 1300 });

    expect(doc).toHaveBeenCalledWith({}, 'recurring_bills', 'bill-1');
    const updated = fakeStore.get('recurring_bills/bill-1');
    expect(updated.amount).toBe(1300);
    expect(updated.updatedAt).toBe('MOCK_SERVER_TIMESTAMP');
  });
});

describe('deleteRecurringBill', () => {
  test('deletes the recurring_bills/<id> doc', async () => {
    fakeStore.set('recurring_bills/bill-1', { name: 'Rent' });

    await deleteRecurringBill('bill-1');

    expect(doc).toHaveBeenCalledWith({}, 'recurring_bills', 'bill-1');
    expect(fakeStore.has('recurring_bills/bill-1')).toBe(false);
  });
});

describe('addBillPayment', () => {
  test('writes to bill_payments with amount coerced via Number() and updates the bill lastPaidDate', async () => {
    fakeStore.set('recurring_bills/bill-1', { name: 'Rent', amount: 1200 });

    const id = await addBillPayment('bill-1', 'u1', '1200', '2026-07-01');

    const [[, paymentData]] = [...fakeStore.entries()].filter(([path]) => path.startsWith('bill_payments/'));
    expect(paymentData.amount).toBe(1200);
    expect(paymentData.billId).toBe('bill-1');

    const bill = fakeStore.get('recurring_bills/bill-1');
    expect(bill.lastPaidDate).toBe(new Date('2026-07-01').toISOString());
    expect(bill.updatedAt).toBe('MOCK_SERVER_TIMESTAMP');
    expect(typeof id).toBe('string');
  });
});

describe('getUserPreferences', () => {
  test('returns docSnap.data() unmodified when the users/<uid> doc exists, without calling setDoc', async () => {
    fakeStore.set('users/u1', { billingCycleStartDay: 15, uid: 'u1' });

    const prefs = await getUserPreferences('u1');

    expect(prefs).toEqual({ billingCycleStartDay: 15, uid: 'u1' });
    expect(setDoc).not.toHaveBeenCalled();
  });

  test('creates and returns defaults when the users/<uid> doc does not exist', async () => {
    const prefs = await getUserPreferences('u2');

    expect(prefs).toEqual({ billingCycleStartDay: 1, uid: 'u2' });
    expect(setDoc).toHaveBeenCalledWith({ path: 'users/u2', id: 'u2' }, { billingCycleStartDay: 1, uid: 'u2' });
    expect(fakeStore.get('users/u2')).toEqual({ billingCycleStartDay: 1, uid: 'u2' });
  });
});

describe('updateUserPreferences', () => {
  test('calls updateDoc on users/<uid> with the given data', async () => {
    fakeStore.set('users/u1', { billingCycleStartDay: 1, uid: 'u1' });

    await updateUserPreferences('u1', { billingCycleStartDay: 15 });

    expect(doc).toHaveBeenCalledWith({}, 'users', 'u1');
    expect(fakeStore.get('users/u1')).toEqual({ billingCycleStartDay: 15, uid: 'u1' });
  });
});

describe('initializeDefaultsIfEmpty', () => {
  test('when the categories snapshot is empty, addDoc is called exactly 5 times with all 5 hardcoded category names present', async () => {
    getDocs.mockImplementationOnce(async () => ({ empty: true, docs: [] }));

    await initializeDefaultsIfEmpty('u1');

    expect(addDoc).toHaveBeenCalledTimes(5);
    const names = addDoc.mock.calls.map(([, data]) => data.name);
    expect(names).toEqual(expect.arrayContaining(['Salary', 'Food', 'Rent', 'Utilities', 'Transport']));
  });

  test('when the categories snapshot is not empty, addDoc is never called', async () => {
    getDocs.mockImplementationOnce(async () => ({ empty: false, docs: [] }));

    await initializeDefaultsIfEmpty('u1');

    expect(addDoc).not.toHaveBeenCalled();
  });
});
