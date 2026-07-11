# Phase 9: Core Data-Layer Test Coverage - Pattern Map

**Mapped:** 2026-07-11
**Files analyzed:** 2 (new test files)
**Analogs found:** 2 / 2 (both via RESEARCH.md's execution-verified, copy-paste-ready patterns — no production code changes this phase)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|-----------------|---------------|
| `src/lib/db.test.js` | test | CRUD + event-driven (Firestore transaction callbacks) | `src/components/features/Vault/FamilyAccessList.test.js` (structure) + RESEARCH.md's execution-verified `jest.mock('firebase/firestore')` fake-store pattern (mock design — no in-repo Firestore-mocking analog exists, this is the first phase to need one) | role-match (structure) / exact (mock design, pre-verified in RESEARCH.md) |
| `src/lib/dateUtils.test.js` | test | transform (pure function, date math) | `src/lib/permissions.test.js` | exact |

## Pattern Assignments

### `src/lib/db.test.js` (test, CRUD/transactional)

**Module under test:** `src/lib/db.js` (329 lines, ~20 exported functions; imports `{ db, storage }` from `./firebase` and Firestore/Storage SDK functions from `firebase/firestore`/`firebase/storage` — see full read above).

**Structural analog:** `src/components/features/Vault/FamilyAccessList.test.js` — for `jest.mock()` + `describe`/`test` file organization (per CONTEXT.md's Reusable Assets pointer). Follow its top-of-file `jest.mock(...)` + `describe('<functionName>', () => { test('<verbose behavior description>', async () => {...}) })` shape.

**Mock design analog (no in-repo precedent — first phase mocking `firebase/firestore`):** Use the execution-verified fake-transaction-store mock from RESEARCH.md `## Architecture Patterns → Pattern 1` and `## Code Examples`, copied verbatim below. This was written and run against this exact `db.js` in this repo (6/6 scratch tests passed) — treat it as the canonical, ready-to-use analog for this file.

**Imports + mock setup pattern (copy verbatim):**
```javascript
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
  addTransaction, adjustAccountBalance, updateTransaction, deleteTransaction,
  // ...import every function under test from './db'
} = require('./db');
```

**CRITICAL — mockImplementation must be installed in `beforeEach`, NOT in the factory** (CRA's Jest preset sets `resetMocks: true`, wiping factory-level implementations after test 1 — see RESEARCH.md Pitfall 1). Full `beforeEach` block, execution-verified in this repo:

```javascript
let fakeStore;
let autoIdCounter;

beforeEach(() => {
  fakeStore = new Map();
  autoIdCounter = 1;

  collection.mockImplementation((_db, path) => ({ path }));
  doc.mockImplementation((dbOrCollRef, pathSeg, id) => {
    if (typeof pathSeg === 'string' && id) {
      return { path: `${pathSeg}/${id}`, id };
    }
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
```

**Core transaction-money-math test pattern** (deep coverage target — `addTransaction`/`updateTransaction`/`deleteTransaction`/`adjustAccountBalance`; execution-verified example):
```javascript
describe('updateTransaction', () => {
  test('moving a $30 expense from acct-1 to acct-2 reverts acct-1 by +30 and applies -30 to acct-2', async () => {
    fakeStore.set('accounts/acct-1', { currentBalance: 70 });
    fakeStore.set('accounts/acct-2', { currentBalance: 200 });

    await updateTransaction(
      'tx-1',
      { accountId: 'acct-1', amount: 30, type: 'expense' },
      { accountId: 'acct-2', amount: 30, type: 'expense' }
    );

    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(100);
    expect(fakeStore.get('accounts/acct-2').currentBalance).toBe(170);
  });
});
```

**Error-propagation pattern** (`addTransaction`'s `db.js:126-133` throw — the one function that fails loud per CONTEXT.md):
```javascript
test('addTransaction throws and propagates "Account does not exist!" when account is missing, writing nothing', async () => {
  await expect(addTransaction({ accountId: 'missing', amount: 10, type: 'expense', uid: 'u1' }))
    .rejects.toThrow('Account does not exist!');
  expect(fakeStore.size).toBe(0);
});
```

**Smoke-test pattern for simple CRUD wrappers** (e.g. `addCategory`/`updateCategory`/`deleteCategory`, `addAccount`/etc.) — assert collection name, doc id, and data payload against the mocked SDK call args directly (no fakeStore needed, or use it for basic round-trip):
```javascript
test('addCategory writes to the categories collection with the given data', async () => {
  addDoc.mockResolvedValueOnce({ id: 'cat-1' });
  const id = await addCategory({ name: 'Food', type: 'expense', uid: 'u1' });
  expect(collection).toHaveBeenCalledWith({}, 'categories');
  expect(addDoc).toHaveBeenCalledWith(expect.anything(), { name: 'Food', type: 'expense', uid: 'u1' });
  expect(id).toBe('cat-1');
});
```
(Adjust per-function: `updateCategory`/`deleteCategory` assert `doc(db, 'categories', id)` + `updateDoc`/`deleteDoc` call; follow same shape for accounts/assets/recurring_bills per RESEARCH.md's Function-by-Function Test Plan table.)

**Full function-by-function test case list:** See RESEARCH.md `## Function-by-Function Test Plan` (both "Deep, edge-case-heavy" and "Lighter smoke tests" tables) — use verbatim as the task checklist for this file; every required assertion (balance math branches, `Number()` coercion, `serverTimestamp` stamps, `createdAt`/`updatedAt`, default `status: 'active'`, `initializeDefaultsIfEmpty`'s 5-call sequential behavior, `getUserPreferences` create-on-missing) is enumerated there with exact `db.js` line references.

---

### `src/lib/dateUtils.test.js` (test, pure-function/transform)

**Analog:** `src/lib/permissions.test.js` (read in full above — 41 lines, `describe('functionName', () => { test('verbose sentence describing scenario and outcome', () => { expect(fn(...)).toEqual(...); }); })`).

**Structure pattern to copy** (from `src/lib/permissions.test.js` lines 1-21):
```javascript
import { getBillingCycleRange, getPreviousBillingCycleRange, getYearRange, getAllTimeRange } from './dateUtils';

describe('getBillingCycleRange', () => {
  test('startDay=31, currentDate in Feb of a non-leap year caps the cycle END date to Feb 27 (day before capped Feb 28)', () => {
    const { startDate, endDate } = getBillingCycleRange(31, new Date(2023, 1, 15));
    expect(startDate.getMonth()).toBe(0);
    expect(startDate.getDate()).toBe(31);
    expect(endDate.getMonth()).toBe(1);
    expect(endDate.getDate()).toBe(27);
  });
});
```

**No `jest.mock()` needed for this file** — `getBillingCycleRange(startDay, currentDate = new Date())` already accepts an injectable `Date`; pass explicit `new Date(year, month, day)` values per test case rather than faking timers (RESEARCH.md `## Architecture Patterns → Pattern 3`, execution-verified).

**Leap-year edge case pattern** (verbatim from RESEARCH.md, execution-verified):
```javascript
test('startDay=29 in March of a non-leap year (2023) caps the previous cycle start to Feb 28', () => {
  const { startDate } = getBillingCycleRange(29, new Date(2023, 2, 15));
  expect(startDate.getMonth()).toBe(1);
  expect(startDate.getDate()).toBe(28);
});

test('startDay=29 in March of a leap year (2024) does NOT cap — Feb 29 exists', () => {
  const { startDate } = getBillingCycleRange(29, new Date(2024, 2, 15));
  expect(startDate.getMonth()).toBe(1);
  expect(startDate.getDate()).toBe(29);
});
```

**Full required test matrix** (start days 29/30/31 x leap/non-leap x month-boundary/year-rollover x time-of-day, plus `getPreviousBillingCycleRange`/`getYearRange`/`getAllTimeRange`): see RESEARCH.md `## Function-by-Function Test Plan → dateUtils.js` table — use verbatim as the task checklist.

---

## Shared Patterns

### Test file structure (describe/test, verbose names)
**Source:** `src/lib/permissions.test.js` (all 41 lines)
**Apply to:** Both new test files.
```javascript
describe('functionName', () => {
  test('full-sentence description of exact scenario and expected outcome', () => {
    expect(actual).toEqual(expected); // or .toBe(), .rejects.toThrow(), etc.
  });
});
```
House style per `.planning/codebase/TESTING.md`: verbose, behavior-driven test names — not optional.

### `resetMocks: true` gotcha (applies only to `db.test.js`)
**Source:** RESEARCH.md `## Common Pitfalls → Pitfall 1`, confirmed at `node_modules/react-scripts/scripts/utils/createJestConfig.js:68`.
**Apply to:** `src/lib/db.test.js` only.
Declare mocks as bare `jest.fn()` in the `jest.mock()` factory; install ALL `.mockImplementation()` calls inside `beforeEach()`, never in the factory itself — otherwise only the first test in the file will pass.

### Firestore ref path-keying (applies only to `db.test.js`)
**Source:** RESEARCH.md `## Architecture Patterns → Pattern 2`.
**Apply to:** `src/lib/db.test.js` only.
Mocked `doc()`/`collection()` must derive `.path`/`.id` from their actual call arguments (not return bare `{}`), so the fake store can key reads/writes to the same logical document across `transaction.get()`/`.update()`/`.set()`/`.delete()` calls.

### No production code changes
**Applies to:** Both files — `src/lib/db.js` and `src/lib/dateUtils.js` are read-only this phase; every test imports them unmodified.

## No Analog Found

None. Both test files have either a direct structural analog in the repo (`permissions.test.js` for `dateUtils.test.js`) or a fully execution-verified mock design documented in RESEARCH.md (for `db.test.js`, which has no in-repo Firestore-mocking precedent since this is the first phase to need one).

## Metadata

**Analog search scope:** `src/lib/*.test.js`, `src/components/features/**/*.test.js`, RESEARCH.md `## Architecture Patterns` / `## Code Examples` / `## Function-by-Function Test Plan`
**Files scanned:** `src/lib/db.js` (329 lines, full read), `src/lib/dateUtils.js` (94 lines, full read), `src/lib/permissions.test.js` (41 lines, full read), 09-CONTEXT.md, 09-RESEARCH.md
**Pattern extraction date:** 2026-07-11
