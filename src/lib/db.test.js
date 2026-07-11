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
