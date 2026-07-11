# Phase 9: Core Data-Layer Test Coverage - Research

**Researched:** 2026-07-11
**Domain:** Jest unit testing of a Firestore modular-SDK data layer (`src/lib/db.js`) and pure date-math utilities (`src/lib/dateUtils.js`) under Create React App's built-in Jest preset
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **Firestore testing strategy — mock `firebase/firestore`, not the emulator.** Every `db.js` function calls the Firestore SDK directly with no abstraction layer, so tests must intercept the SDK somehow. Chose `jest.mock('firebase/firestore')` over the Firestore Local Emulator Suite because: (1) it matches 100% of this codebase's existing test convention per `.planning/codebase/TESTING.md` — every current test mocks its external dependencies, none use a live/emulated backend; (2) it keeps this phase fast and self-contained, no new dev-environment dependency; (3) Phase 12 already scopes emulator setup specifically for Firestore *rules* testing (`@firebase/rules-unit-testing`), which cannot be mocked since it tests the rules engine itself — that's the natural place for emulator infrastructure to land, not here. `runTransaction`'s callback-based API needs a mocked `transaction` object exposing `.get()`/`.update()`/`.set()`/`.delete()` against an in-test fake document store, so the mock can validate the actual read-then-write logic inside each transaction (e.g. `updateTransaction`'s cross-account balance reversal), not just that Firestore functions were called.
- **Coverage depth is prioritized, not uniform.** `db.js` has ~20 exported functions. Deep, edge-case-heavy tests go on the money-math functions with real logic: `adjustAccountBalance`, `addTransaction`, `updateTransaction` (including its same-account vs. cross-account balance-reversal branches), `deleteTransaction`. Lighter smoke tests (confirm the right Firestore function fires with the right collection/id/data shape) are sufficient for simple one-line CRUD wrappers: category/account/asset/recurring-bill add/update/delete, `addAssetPriceHistory`, `updateAssetHistory`, `addBillPayment`, `getUserPreferences`/`updateUserPreferences`, `initializeDefaultsIfEmpty`. Every exported function still gets at least a smoke test — this is a prioritization of testing effort, not a scope cut.
- **`uploadReceipt` is out of scope for this phase.** It's Firebase *Storage* (`ref`/`uploadBytes`/`getDownloadURL`), a different SDK surface with no money-math logic. Leave it untested for now.
- **`dateUtils.js` scope covers all 4 exported functions**, not just `getBillingCycleRange`. `getPreviousBillingCycleRange`, `getYearRange`, and `getAllTimeRange` are small and in the same file being newly tested. `getBillingCycleRange` still gets the deepest edge-case coverage (start days 29/30/31 across leap/non-leap months) since it has the actual date-wrapping logic; the other three are lighter, more straightforward assertions.

### Claude's Discretion

All technical implementation decisions for this phase were delegated to Claude (the user opted out of live discussion — "anything that doesn't require my help"). The decisions above ARE the discretion calls, made with rationale documented so it's visible rather than silently assumed. No further open discretion areas remain; this research operationalizes those decisions into concrete, verified test-writing patterns.

### Deferred Ideas (OUT OF SCOPE)

- `uploadReceipt` test coverage — not urgent (no money-math risk); could be picked up in a future phase if Firebase Storage upload reliability becomes a concern.
- Firestore emulator-backed integration tests for `db.js` — not pursued this phase per the testing-strategy decision above; could be revisited later if mocked tests prove insufficient to catch a real transaction-semantics bug.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| TEST-01 | `src/lib/db.js`'s Firestore CRUD operations (categories, accounts, transactions, assets, recurring bills, `adjustAccountBalance`) have unit test coverage | `## Architecture Patterns` (fake-transaction-store mock design, verified working against every money-math function in `db.js`) and `## Code Examples` provide the complete, execution-tested mock and a full function-by-function test plan in `## Function-by-Function Test Plan` |
| TEST-02 | `src/lib/dateUtils.js`'s billing-cycle math (`getBillingCycleRange`) has unit test coverage, including edge cases for start days 29/30/31 across leap and non-leap months | `## Code Examples` (Date-injection pattern, verified) and `## Function-by-Function Test Plan` enumerate the exact leap/non-leap/start-day matrix and expected boundary dates |
</phase_requirements>

## Summary

This phase adds two new test files (`src/lib/db.test.js`, `src/lib/dateUtils.test.js`) to a codebase where every existing test mocks its external dependencies but **none currently mock `firebase/firestore` directly** — this is the first phase to need that. The research therefore centered on designing and *empirically verifying* (by writing scratch test files and running `npm test` against them in this exact repo, then deleting them) a mock architecture that can validate `runTransaction`'s read-then-write balance logic, not just assert "some Firestore function was called."

Two findings materially change how the plan must be written, both discovered only through hands-on verification in this repo (not documented anywhere externally found):

1. **CRA's Jest preset sets `resetMocks: true`** (`node_modules/react-scripts/scripts/utils/createJestConfig.js:68`). This wipes every `jest.fn()`'s implementation before each test runs. A `jest.mock('firebase/firestore', factory)` that sets `mockImplementation` once inside the factory will silently stop working after the first test — implementations must be (re-)installed in `beforeEach`. This is the single most important pitfall for this phase and is **not obvious from reading `db.js` or any generic Firebase-mocking tutorial** — it was found by reading the installed `react-scripts` source and confirmed by a failing-then-passing test run.
2. **`dateUtils.js`'s `getBillingCycleRange(startDay, currentDate = new Date())` already accepts the date as an injectable parameter.** This means the leap-year/edge-case tests need **no Date/timer mocking whatsoever** — just pass explicit `new Date(year, month, day)` values per test case. This is simpler and more reliable than `jest.useFakeTimers()` + `jest.setSystemTime()`, and was verified against all of this phase's required edge cases (start days 29/30/31, leap year 2024, non-leap year 2023).

Both findings, plus a complete, execution-verified fake-transaction-store mock covering `addTransaction`, `updateTransaction` (same-account and cross-account branches), `deleteTransaction`, and `adjustAccountBalance`, are documented below with copy-pasteable code.

**Primary recommendation:** Build one shared `jest.mock('firebase/firestore', ...)` factory (bare `jest.fn()`s, no `jest.requireActual`) per test file, install all implementations — including a hand-rolled in-memory-Map-backed `runTransaction` fake — inside `beforeEach`, and also `jest.mock('./firebase', () => ({ db: {}, storage: {} }))` to avoid ever executing the real `firebase/app`/`firebase/auth`/`firebase/storage` modules. For `dateUtils.test.js`, skip Date mocking entirely and inject explicit `Date` objects per test case.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Firestore CRUD test coverage (`db.js`) | Data Layer (pure module, no framework) | — | `db.js` has no React/UI dependency; it's a thin wrapper directly over the Firestore SDK, tested in total isolation via `jest.mock('firebase/firestore')` |
| Transaction/balance-math correctness (`adjustAccountBalance`, `addTransaction`, `updateTransaction`, `deleteTransaction`) | Data Layer | — | Money-math logic lives entirely inside the `runTransaction` callbacks in `db.js`; no other tier touches this logic — components call these functions but never replicate the arithmetic |
| Billing-cycle date math (`dateUtils.js`) | Data Layer (pure functions) | — | Pure, framework-free date arithmetic; consumed by `FinanceContext.js` (React tier) but the logic under test has zero framework coupling — test at the pure-function level, not through a component |
| Test execution/tooling | Build/Test Tooling (CRA's bundled Jest 27 via `react-scripts test`) | — | No new test runner or config needed; this phase only adds test files, consuming the existing `npm test` entrypoint |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| jest | 27.5.1 (bundled via `react-scripts@5.0.1`) [VERIFIED: `npm ls jest` in this repo] | Test runner, assertions, mocking (`jest.fn`, `jest.mock`) | Already the only test runner in this codebase; no config file exists — config lives inside CRA's preset |
| @testing-library/jest-dom | ^6.9.1 [VERIFIED: package.json] | Custom DOM matchers | Already installed; not needed for `db.test.js`/`dateUtils.test.js` since neither renders DOM, but available if any smoke test wants it |
| firebase | ^12.15.0 (12.16.0 latest on registry) [VERIFIED: `npm view firebase version` → 12.16.0] | The real SDK whose `firebase/firestore` export surface is being mocked | Already installed; **no new dependency needed** — the mock is hand-written against the existing modular SDK function signatures already used by `db.js` |

### Supporting

None. No new test-support libraries are needed for this phase — see "Alternatives Considered" below for why a third-party Firestore mock library was considered and rejected.

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Hand-written `jest.mock('firebase/firestore', factory)` | `firestore-jest-mock` npm package (provides `mockModularCollection`/`mockModularDoc`/`mockRunTransaction`-style helpers for the v9+ modular SDK) [ASSUMED — found via WebSearch, not verified against registry this session] | Would add a new devDependency for a single phase, breaking the codebase's 100% "no mocking library, just `jest.fn()`" convention documented in `TESTING.md`. The hand-written approach was chosen per CONTEXT.md's locked decision and was fully verified to work in ~30 minutes of research; a third-party library is not needed for a stable API surface this small (~11 Firestore functions used across `db.js`) |
| Explicit `Date` injection for `dateUtils.test.js` | `jest.useFakeTimers()` + `jest.setSystemTime()` | Faking the system clock is the standard approach when code calls `new Date()` internally with no way to inject a value. `getBillingCycleRange` already exposes `currentDate` as a parameter, so faking global time is unnecessary complexity — explicit injection is simpler, faster, and cannot leak between tests (no `afterEach(() => jest.useRealTimers())` needed) |
| Mocking `firebase/firestore` at the SDK boundary | Firestore Local Emulator Suite + `@firebase/rules-unit-testing` | Explicitly rejected per CONTEXT.md locked decision — reserved for Phase 12's rules-testing scope, which needs a *real* rules engine and cannot be mocked |

**Installation:** None required — no new packages.

## Package Legitimacy Audit

**Not applicable.** This phase adds test files only and installs zero new packages; `firebase`, `jest` (via `react-scripts`), and `@testing-library/*` are all pre-existing dependencies already vetted and in use elsewhere in the codebase. The Package Legitimacy Gate is skipped per its own scope ("whenever this phase installs external packages").

## Architecture Patterns

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│  db.test.js (Jest test file — this phase's deliverable)         │
│                                                                    │
│  jest.mock('./firebase', ...) ──► db: {}, storage: {}            │
│  jest.mock('firebase/firestore', ...) ──► collection/doc/getDoc/ │
│    setDoc/addDoc/updateDoc/deleteDoc/query/where/getDocs/        │
│    serverTimestamp/runTransaction  (all bare jest.fn())          │
│                                                                    │
│  beforeEach(): installs .mockImplementation() on EVERY mocked    │
│    fn (required — CRA sets resetMocks:true, wipes them per test) │
│    + resets an in-memory `fakeStore = new Map()` keyed by        │
│    "<collection>/<id>" path strings                              │
│         │                                                         │
│         ▼                                                         │
│  test('...', async () => {                                       │
│    fakeStore.set('accounts/acct-1', { currentBalance: 100 });    │  ← Arrange
│    await addTransaction({ accountId: 'acct-1', amount: 30,       │  ← Act (real db.js code runs)
│                            type: 'expense', uid: 'u1' });         │
│    expect(fakeStore.get('accounts/acct-1').currentBalance)       │  ← Assert on the
│      .toBe(70);                                                  │    fake store's
│  });                                                              │    post-state, not
│                                                                    │    just call args
└─────────────────────────────────────────────────────────────────┘
         │  imports (real, unmocked)
         ▼
┌─────────────────────────────────────────────────────────────────┐
│  src/lib/db.js  (module under test — NOT modified this phase)    │
│                                                                    │
│  addTransaction(data) calls the MOCKED runTransaction(db, cb):   │
│    cb(transaction) receives the fake transaction object          │
│    - transaction.get(accountRef)   → reads fakeStore              │
│    - transaction.update(ref, {..}) → writes fakeStore immediately │
│    - transaction.set(ref, {..})    → writes fakeStore immediately │
│  Real balance-math arithmetic (data.type === 'expense' ? ... )   │
│  executes for real — this is what the test is actually verifying │
└─────────────────────────────────────────────────────────────────┘
```

```
┌─────────────────────────────────────────────────────────────────┐
│  dateUtils.test.js                                                │
│                                                                    │
│  NO jest.mock() at all — no Date faking, no timers                │
│                                                                    │
│  test('...', () => {                                             │
│    const { startDate, endDate } = getBillingCycleRange(           │
│      31, new Date(2023, 1, 15)   ◄── explicit Date injected      │
│    );                                                              │  directly as the 2nd
│    expect(startDate.getDate()).toBe(31);                         │  positional arg —
│  });                                                               │  the function already
└─────────────────────────────────────────────────────────────────┘  supports this
```

### Recommended Project Structure

```
src/lib/
├── db.js                # unchanged — module under test
├── db.test.js            # NEW — this phase
├── dateUtils.js          # unchanged — module under test
├── dateUtils.test.js     # NEW — this phase
└── permissions.test.js   # existing — style reference (pure-function testing)
```

Both new files are co-located with the module under test, matching every existing test file in the repo (per `.planning/codebase/TESTING.md`).

### Pattern 1: Fake-transaction-store mock for `runTransaction`

**What:** A `Map`-backed in-memory document store (`fakeStore`), keyed by `"<collection>/<id>"` path strings produced by mocked `doc()`/`collection()`. The mocked `runTransaction(db, updateFn)` builds a `transaction` object whose `.get()`/`.update()`/`.set()`/`.delete()` methods read/write that same `fakeStore`, then calls `await updateFn(transaction)` and returns/propagates its result (including thrown errors, which reject the outer promise — matching real Firestore `runTransaction` semantics).

**When to use:** Any test exercising `adjustAccountBalance`, `addTransaction`, `updateTransaction`, or `deleteTransaction` — i.e., any function in `db.js` that calls `runTransaction`.

**Why this satisfies the phase's core requirement:** It lets tests assert on the *resulting state* (`fakeStore.get('accounts/acct-1').currentBalance`) after the real `db.js` arithmetic has run, proving the read-then-write balance logic is correct — not merely that `transaction.update` was called with *some* arguments.

**Example (execution-verified in this repo — 6/6 tests passed, see Verification note below):**
```javascript
// Source: hand-written, verified by running `CI=true npx react-scripts test`
// against this exact db.js in this repo (then deleted — scratch file, not committed)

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

const { addTransaction, adjustAccountBalance, updateTransaction, deleteTransaction } = require('./db');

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
    return updateFn(tx); // propagates return value AND thrown errors, matching real runTransaction
  });
});
```

**Verification performed this session:** This exact mock (plus `fakeStore.set('accounts/acct-1', { currentBalance: 100 })` seeding) was used to write and run scratch tests for `addCategory` (smoke test), `addTransaction` (expense decrements balance + writes tx doc; throws and writes nothing when account missing), `adjustAccountBalance` (balance increase writes an income adjustment), `updateTransaction` (cross-account move reverses old account and applies to new account), and `deleteTransaction` (reverses an expense's balance effect). All 6 tests passed against the real, unmodified `src/lib/db.js` in this repo, then the scratch file was deleted (`git status` confirms clean tree). **[VERIFIED: executed in this repo]**

### Pattern 2: `doc()`/`collection()` referential-identity handling

**What:** `db.js` calls `doc(db, 'accounts', accountId)` in multiple places for the *same* logical document across a single test (e.g., `addTransaction` reads then updates the same account ref). Real Firestore `DocumentReference`s from repeated `doc()` calls with the same path are NOT `===`-identical either, but they compare correctly via `.path`. The mock replicates this: keying the fake store by `ref.path` (a plain string) means separate `doc()` calls for the same collection+id always resolve to the same store entry, without needing object identity.

**When to use:** Any time a test needs `transaction.get(ref)` followed later by `transaction.update(sameLogicalRef, ...)` to observe consistent state, or when a smoke test wants to assert the collection/id/data shape passed to `updateDoc`/`setDoc`/`deleteDoc`.

**Anti-pattern to avoid:** Do NOT return a bare object with no derivable path/id from mocked `doc()`/`collection()` (e.g., `doc: jest.fn(() => ({}))`) — then every call is a structurally-identical-but-referentially-distinct object, and there is no way to key a fake store or assert "the same account was read and updated."

### Pattern 3: Explicit `Date` injection instead of faking the system clock

**What:** `getBillingCycleRange(startDay, currentDate = new Date())` (and by extension `getPreviousBillingCycleRange`, which calls it) already accept the reference date as a parameter. Tests should call `getBillingCycleRange(31, new Date(2023, 1, 15))` directly rather than mocking global `Date`/timers.

**When to use:** All of `dateUtils.test.js`. `getYearRange(currentDate = new Date())` and `getAllTimeRange()` (no date parameter at all — it returns a fixed 1970–2100 range) follow the same principle: `getYearRange` also takes `currentDate` and needs no mocking; `getAllTimeRange` needs no date input at all.

**Why not `jest.useFakeTimers()` + `jest.setSystemTime()`:** That is the standard Jest pattern *when code internally calls `new Date()` with no way to inject a value* [CITED: multiple Jest-mocking-Date guides found via WebSearch, general industry pattern, MEDIUM confidence]. Since this codebase's functions already support injection via a default parameter, adding fake timers would be unnecessary indirection with no test-quality benefit, and would require `afterEach(() => jest.useRealTimers())` cleanup to avoid bleeding into other test files. **[VERIFIED: executed in this repo — 6/6 scratch tests passed covering leap year 2024 / non-leap year 2023 start-day 29/31 boundary math using pure Date injection, no timer mocking]**

**Example:**
```javascript
// Source: hand-written, verified by running `CI=true npx react-scripts test`
// against this exact dateUtils.js in this repo (scratch file, then deleted)
const { getBillingCycleRange } = require('./dateUtils');

test('startDay=31, currentDate in Feb of a non-leap year caps the cycle END date to Feb 27 (day before capped Feb 28)', () => {
  const { startDate, endDate } = getBillingCycleRange(31, new Date(2023, 1, 15));
  expect(startDate.getMonth()).toBe(0);  // cycle started in January (has 31 days)
  expect(startDate.getDate()).toBe(31);
  expect(endDate.getMonth()).toBe(1);    // February
  expect(endDate.getDate()).toBe(27);    // Feb 31 doesn't exist -> capped to Feb 28 -> minus 1 day
});

test('startDay=31, currentDate in Feb of a LEAP year caps the cycle END date to Feb 28', () => {
  const { endDate } = getBillingCycleRange(31, new Date(2024, 1, 15));
  expect(endDate.getMonth()).toBe(1);
  expect(endDate.getDate()).toBe(28); // Feb 29 (leap) minus 1 day = Feb 28
});
```

### Anti-Patterns to Avoid

- **Asserting only on mock call arguments for transaction functions:** `expect(runTransaction).toHaveBeenCalled()` alone proves nothing about correctness — it would pass even if the balance math inside the callback were completely wrong. Always let the real callback execute against the fake store and assert on resulting state (per Pattern 1).
- **Setting `mockImplementation` only inside the `jest.mock()` factory:** Works for the first test in the file, then silently returns `undefined` for every subsequent test because of `resetMocks: true` (verified in this repo — see Common Pitfalls). This produces confusing failures where the FIRST test passes and all subsequent ones fail with "Cannot read properties of undefined."
- **Calling `jest.requireActual('firebase/firestore')` inside the mock factory:** Not needed here (the factory replaces every export used), and doing so forces Jest to load and transform the real `firebase/firestore` ESM package, adding transform risk with no benefit since every function actually used by `db.js` is being replaced anyway.
- **Mocking Date/timers for `dateUtils.js`:** Unnecessary given the existing `currentDate` parameter (see Pattern 3) — adds complexity and a cleanup burden for zero benefit.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Verifying Firestore transaction atomicity itself | A "real" transactional semantics simulator (retry-on-conflict, staged writes not visible until commit, etc.) | The simple immediate-apply fake store described in Pattern 1 | `db.js`'s transaction callbacks never read a value they just wrote within the same callback (each function reads once, then writes once/twice) — full transactional fidelity (staged writes, conflict retries) is FirestoreSDK/emulator territory, explicitly out of scope per CONTEXT.md. Building it here would be solving a problem this phase doesn't have |
| Deep date/calendar edge cases | A general-purpose calendar library mock or your own leap-year calculation helper in the test file | Plain `new Date(year, month, day)` construction — JS's `Date` constructor already handles leap years correctly (`new Date(2024, 1, 29)` is valid; `new Date(2023, 1, 29)` rolls to March 1) | `dateUtils.js` itself already relies on this JS `Date` rollover behavior (see its own comment at `dateUtils.js:28-30`); tests should exploit the same well-defined behavior, not reimplement calendar math |

**Key insight:** Every hand-roll temptation in this phase (a real transaction engine, a calendar library) would be over-engineering a test double. The phase's whole purpose is to lock in the *existing* hand-rolled behavior of `db.js`/`dateUtils.js`, not to build more robust replacements.

## Function-by-Function Test Plan

> Derived directly from CONTEXT.md's "coverage depth is prioritized, not uniform" decision. This is the map the planner should turn into tasks.

### Deep, edge-case-heavy (money-math functions in `db.js`)

| Function | Required test cases |
|----------|---------------------|
| `adjustAccountBalance` | oldBalance === newBalance → no-op (assert `runTransaction` never called, per the early `return` at `db.js:94`); balance increase → writes `type: 'income'`, `amount: Math.abs(difference)`, `description: 'Manual Balance Adjustment'`; balance decrease → writes `type: 'expense'`; account balance itself updated to `newBalance` exactly |
| `addTransaction` | `type: 'expense'` decrements account `currentBalance` by `amount`; `type: 'income'` increments it; account missing → throws `"Account does not exist!"` **and propagates** (not swallowed) — assert via `.rejects.toThrow(...)`, and assert no transaction doc was written; `currentBalance` defaults to `0` when the account doc has no `currentBalance` field (`|| 0` fallback at `db.js:134`); the written transaction doc includes a `timestamp` field (mocked `serverTimestamp()` sentinel) |
| `updateTransaction` | same-account branch: old amount reverted then new amount applied to the SAME account, single `transaction.update` call reflecting the net; cross-account branch: old account balance reverted, new account balance has new amount applied, **two separate accounts** end in correct independent states; `oldAccountDoc.exists() === false` → skip reverting silently (no throw — `db.js:194`/`201` guard with `if (...exists())`, not an invariant throw like `addTransaction`); same for `newAccountDoc.exists() === false` in the cross-account branch (`db.js:206`) |
| `deleteTransaction` | expense reversed → balance increases by `amount`; income reversed → balance decreases by `amount`; account doc missing (`exists() === false`) → skip balance update but still delete the transaction doc (`db.js:159`/`171` — deletion is unconditional, balance update is conditional) |

### Lighter smoke tests (simple CRUD wrappers)

| Function(s) | What to assert |
|-------------|-----------------|
| `addCategory`/`updateCategory`/`deleteCategory` | correct collection name (`'categories'`), correct doc id, correct data payload passed to `addDoc`/`updateDoc`/`deleteDoc` |
| `addAccount`/`updateAccount`/`deleteAccount` | same shape, collection `'accounts'` |
| `addAsset`/`updateAsset`/`deleteAsset`/`markAssetClosed` | collection `'assets'`; `addAsset` defaults `status` to `'active'` when not provided (`db.js:244`) and stamps `createdAt`; `updateAsset` stamps `updatedAt`; `markAssetClosed` sets `status: 'closed'` + `closedAt` |
| `addAssetPriceHistory`/`updateAssetHistory` | collection `'asset_history'`; `value` coerced via `Number(value)` (`db.js:277`) |
| `addRecurringBill`/`updateRecurringBill`/`deleteRecurringBill` | collection `'recurring_bills'`; `createdAt`/`updatedAt` stamps present |
| `addBillPayment` | writes to `'bill_payments'` with `amount: Number(amount)`, **and** calls `updateRecurringBill` with a `lastPaidDate` derived via `new Date(date).toISOString()` — this function composes two other functions, worth asserting both effects happen |
| `getUserPreferences` | doc exists → returns `docSnap.data()` unmodified; doc does NOT exist → writes `{ billingCycleStartDay: 1, uid }` defaults via `setDoc` AND returns that same object |
| `updateUserPreferences` | calls `updateDoc` on `users/{uid}` with the given data |
| `initializeDefaultsIfEmpty` | `snapshot.empty === true` → calls `addDoc` exactly 5 times (one per hardcoded default category, `db.js:39-45`) sequentially; `snapshot.empty === false` → `addDoc` never called |

### `dateUtils.js` (all 4 exported functions, per CONTEXT.md)

| Function | Required test cases |
|----------|---------------------|
| `getBillingCycleRange` (deepest coverage, per TEST-02) | **Start day 29:** currentDate in Feb of a leap year (2024) with `currentDay < 29` → cycle start caps to Feb 29; same in a non-leap year (2023) → caps to Feb 28. **Start day 30:** currentDate ON the 30th of a 30-day month → same-month start; currentDate in Feb → caps to last day of Feb (28 or 29 depending on leap-ness). **Start day 31:** currentDate in a 30-day month (Apr/Jun/Sep/Nov) → caps to the 30th; currentDate in Feb → caps to 28/29. **Both boundaries:** verify `endDate` is `startDate of next cycle minus 1 day`, correctly capped the same way. **Year rollover:** startDay causing `cycleStartMonth < 0` wraps to December of the previous year (`dateUtils.js:19-22`); similarly `cycleEndMonth > 11` wraps to January of the next year (`dateUtils.js:39-42`). **Time-of-day:** `startDate` is set to `00:00:00.000` and `endDate` to `23:59:59.999` regardless of input `currentDate`'s time component |
| `getPreviousBillingCycleRange` | Composes `getBillingCycleRange` by subtracting 1 day from the current cycle's start and recomputing — at minimum one test proving the previous cycle's `endDate` is exactly 1 day before the current cycle's `startDate`, plus one edge case reusing a start-day-31/Feb scenario to prove composition doesn't break the capping logic |
| `getYearRange` | returns Jan 1 00:00:00.000 through Dec 31 23:59:59.999 of `currentDate`'s year; defaults to the real current year when no `currentDate` passed (loose smoke assertion only, non-deterministic day) |
| `getAllTimeRange` | returns exactly `{ startDate: new Date(1970,0,1), endDate: new Date(2100,11,31) }` — no input, trivial fixed-value assertion |

## Common Pitfalls

### Pitfall 1: `resetMocks: true` silently strips `jest.mock()` factory implementations after the first test

**What goes wrong:** A `jest.mock('firebase/firestore', () => ({ addDoc: jest.fn(async () => ({ id: 'x' })) }))` factory-level implementation works for the FIRST test in the file, then every subsequent test sees `addDoc` return `undefined`, causing `TypeError: Cannot read properties of undefined (reading 'id')` or similar.

**Why it happens:** `react-scripts`' bundled Jest config hardcodes `resetMocks: true` (`node_modules/react-scripts/scripts/utils/createJestConfig.js:68`, confirmed present in this repo's installed `react-scripts@5.0.1`). Per Jest semantics, `resetMocks` calls `.mockReset()` on every mock function before each test, which clears BOTH recorded calls AND any implementation set via `.mockImplementation()` — including implementations set as the initial factory function passed to `jest.fn(impl)`.

**How to avoid:** Declare mocks as bare `jest.fn()` in the `jest.mock()` factory (no implementation), then call `.mockImplementation(...)` on each one inside a top-level `beforeEach()` in the test file. This was empirically confirmed in this repo: the exact same mock code failed on tests 2+ when implementations were set in the factory, and passed 6/6 once moved into `beforeEach`.

**Warning signs:** A test suite where only the FIRST test (in file order) passes and all subsequent ones fail with "undefined" errors on a mocked function's return value — this is the signature of `resetMocks` stripping implementations, not a logic bug in `db.js`.

**Confidence: HIGH — [VERIFIED: executed in this repo].** This is not documented in any generic Firebase-mocking tutorial found via search; it is specific to this project's CRA-based Jest config.

### Pitfall 2: `docRef`/`collectionRef` objects need a derivable path, or the fake store can't key writes to reads

**What goes wrong:** If `doc()`/`collection()` mocks return `{}` or a fresh unrelated object on every call, a test cannot verify that `transaction.get(accountRef)` and `transaction.update(accountRef, ...)` (same logical account, two separate `doc(db, 'accounts', id)` calls under the hood in real Firestore usage patterns, though `db.js` actually reuses one `accountRef` per transaction — still applies across `getDoc`/`updateDoc` pairs elsewhere) are operating on the same document.

**Why it happens:** Real Firestore `DocumentReference`s are comparable by path, not by object identity; a naive mock that ignores the path arguments loses this.

**How to avoid:** Always derive `.path` (and `.id`) from the actual arguments passed to `doc()`/`collection()` mocks, and key the fake store `Map` by that path string (see Pattern 1/2 above).

**Warning signs:** Tests where `fakeStore` never contains the expected key, or where balance calculations always read `undefined`/fall back to defaults regardless of seeded data.

### Pitfall 3: `addTransaction`'s thrown error inside `runTransaction` must propagate, not be swallowed by the mock

**What goes wrong:** If the mocked `runTransaction` wraps `updateFn(tx)` in a `try/catch` that logs and resolves instead of rejecting, `addTransaction`'s `throw new Error("Account does not exist!")` (the one function in this file that fails loud, per CONTEXT.md's Established Patterns) will never surface to the caller, and `.rejects.toThrow(...)` assertions will fail silently pass-through as resolved.

**Why it happens:** Easy to over-engineer the mock's error handling when writing it from scratch.

**How to avoid:** The mocked `runTransaction` should simply `return updateFn(tx)` (no try/catch) so a thrown error inside `updateFn` produces a rejected promise exactly like the real SDK. Verified in this repo: the "account does not exist" test correctly rejected with `.rejects.toThrow('Account does not exist!')` and `fakeStore.size` remained `0` (no partial writes).

### Pitfall 4: Real `firebase/app`/`firebase/auth`/`firebase/storage` side effects if `./firebase` isn't also mocked

**What goes wrong:** `db.js` imports `{ db, storage } from './firebase'`, and `./firebase.js` calls real `initializeApp`/`getAuth`/`getFirestore`/`getStorage` with hardcoded production Firebase config at module-import time. If only `firebase/firestore` is mocked (not `./firebase`), then `getFirestore` (mocked) is fine, but `getAuth`/`getStorage`/`initializeApp` from `firebase/auth`/`firebase/storage`/`firebase/app` still execute for real — unnecessary real-SDK code paths executing during a unit test, and a source of potential jsdom-environment warnings (auth persistence setup) or slower test startup.

**How to avoid:** Also `jest.mock('./firebase', () => ({ db: {}, storage: {} }))` in `db.test.js`. Since `db.js` only ever passes `db`/`storage` through to the (mocked) `firebase/firestore`/`firebase/storage` SDK functions as an opaque first argument — never dereferencing their properties directly — a plain empty object placeholder is sufficient and keeps the test fully isolated from any real Firebase SDK code path.

**Confidence: HIGH — [VERIFIED: executed in this repo]** as part of the same scratch-test verification (all 4 mock-verification files used this pattern and ran cleanly with no warnings).

## Code Examples

Both patterns below were executed against the real `src/lib/db.js` and `src/lib/dateUtils.js` in this repo this session (scratch files, not committed) and are copy-paste-ready starting points for the actual `db.test.js`/`dateUtils.test.js`.

### Full transaction-callback mock + one deep money-math test

```javascript
// Source: hand-written and execution-verified in this repo, 2026-07-11
jest.mock('./firebase', () => ({ db: {}, storage: {} }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(), doc: jest.fn(), getDoc: jest.fn(), setDoc: jest.fn(),
  addDoc: jest.fn(), updateDoc: jest.fn(), deleteDoc: jest.fn(),
  query: jest.fn(), where: jest.fn(), getDocs: jest.fn(),
  serverTimestamp: jest.fn(), runTransaction: jest.fn(),
}));

const {
  collection, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, getDocs, serverTimestamp, runTransaction,
} = require('firebase/firestore');
const { updateTransaction } = require('./db');

let fakeStore, autoIdCounter;

beforeEach(() => {
  fakeStore = new Map();
  autoIdCounter = 1;
  // ... install all mockImplementation() calls as shown in Pattern 1 above ...
});

describe('updateTransaction', () => {
  test('moving a $30 expense from acct-1 to acct-2 reverts acct-1 by +30 and applies -30 to acct-2', async () => {
    fakeStore.set('accounts/acct-1', { currentBalance: 70 });  // already -30'd by the original tx
    fakeStore.set('accounts/acct-2', { currentBalance: 200 });

    await updateTransaction(
      'tx-1',
      { accountId: 'acct-1', amount: 30, type: 'expense' },
      { accountId: 'acct-2', amount: 30, type: 'expense' }
    );

    expect(fakeStore.get('accounts/acct-1').currentBalance).toBe(100); // reverted
    expect(fakeStore.get('accounts/acct-2').currentBalance).toBe(170); // new expense applied
  });
});
```

### `getBillingCycleRange` leap-year edge case

```javascript
// Source: hand-written and execution-verified in this repo, 2026-07-11
const { getBillingCycleRange } = require('./dateUtils');

test('startDay=29 in March of a non-leap year (2023) caps the previous cycle start to Feb 28', () => {
  const { startDate } = getBillingCycleRange(29, new Date(2023, 2, 15)); // March 15, currentDay(15) < startDay(29)
  expect(startDate.getMonth()).toBe(1);  // February
  expect(startDate.getDate()).toBe(28);  // capped, 2023 is not a leap year
});

test('startDay=29 in March of a leap year (2024) does NOT cap — Feb 29 exists', () => {
  const { startDate } = getBillingCycleRange(29, new Date(2024, 2, 15));
  expect(startDate.getMonth()).toBe(1);
  expect(startDate.getDate()).toBe(29);  // no capping needed, 2024 is a leap year
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|---------------|--------|
| Firebase v8 namespaced SDK (`firebase.firestore().collection(...).doc(...)`) | Firebase v9+ modular SDK (`collection(db, ...)`, `doc(db, ...)`, tree-shakeable free functions) | Firebase v9, 2021; this repo is on v12.15/12.16 | Mocking strategy must mock free functions imported from `'firebase/firestore'`, not chained methods on a namespaced object — the pattern documented in this research is specific to the modular SDK and would NOT work for v8-style code |

**Deprecated/outdated:** N/A — this repo has no legacy v8 Firestore usage to account for.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `firestore-jest-mock` npm package exists and supports the v9 modular SDK with `mockModularCollection`/`mockModularDoc` helpers | Standard Stack → Alternatives Considered | Low — this package is explicitly NOT recommended for use in this phase (hand-written mock chosen instead per locked CONTEXT.md decision); the claim is informational only, not load-bearing for the plan |

**All load-bearing claims in this research (the mock architecture, the `resetMocks: true` pitfall, and the Date-injection approach) were empirically verified by executing test code against the actual `db.js`/`dateUtils.js` in this repo this session, not merely assumed from training data or unverified web sources.**

## Open Questions (RESOLVED)

1. **Should `initializeDefaultsIfEmpty`'s "5 sequential `addDoc` calls" smoke test assert call ORDER, or just call COUNT + aggregate content?** — **RESOLVED:** count + aggregate content, order-insensitive. Implemented in `09-01-PLAN.md` Task 2.
   - What we know: `db.js:48-50` uses a `for...of` loop calling `await addDoc(...)` sequentially (explicitly not `Promise.all`, per the comment "to avoid rate limits on new accounts").
   - What's unclear: Whether the test should assert `addDoc.mock.calls[0][1].name === 'Salary'` (order-sensitive) or just that all 5 category names appear across the 5 calls in any order (order-insensitive, more resilient to a harmless future reordering of the `defaultCategories` array).
   - Recommendation: Assert count (`toHaveBeenCalledTimes(5)`) plus that each of the 5 hardcoded category names appears somewhere across `addDoc.mock.calls` — avoids over-specifying an implementation detail (array order) that isn't part of the documented contract.

2. **Should `getYearRange`'s "no `currentDate` argument" default-parameter case use the real current date, or is that acceptable as a smoke-only assertion?** — **RESOLVED:** always pass an explicit `currentDate` in tests for full determinism, even though the production default exists. Implemented in `09-02-PLAN.md` Task 2.
   - What we know: Per CONTEXT.md, `getYearRange` gets "lighter, more straightforward assertions" (not `getBillingCycleRange`'s deep edge-case treatment).
   - What's unclear: Whether a loose assertion (`startDate.getMonth() === 0 && endDate.getMonth() === 11`) without pinning the year is sufficient, or whether the plan should mandate always passing an explicit `currentDate` for full determinism.
   - Recommendation: Always pass an explicit `currentDate` in `getYearRange` tests too (trivial to do, and removes any theoretical New Year's Eve/Day flakiness) — there's no reason to rely on the default parameter in a test even though it exists for production callers.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Running `npm test` | Yes | v24.18.0 [VERIFIED: `node --version` in this repo] | — |
| npm / react-scripts test runner | Test execution | Yes | react-scripts 5.0.1, jest 27.5.1 [VERIFIED: `npm ls jest`] | — |
| firebase (npm package) | Import surface being mocked | Yes | 12.15.0 installed, 12.16.0 latest on registry [VERIFIED: `npm view firebase version`] | — |

**Missing dependencies with no fallback:** None.
**Missing dependencies with fallback:** None — everything this phase needs is already installed and working.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Jest 27.5.1, via `react-scripts test` (CRA's bundled preset; no standalone `jest.config.*`) [VERIFIED: `npm ls jest`, `node_modules/react-scripts/scripts/utils/createJestConfig.js`] |
| Config file | none — config lives inside `react-scripts`; `resetMocks: true` is a critical hardcoded default (see Common Pitfalls) |
| Quick run command | `CI=true npx react-scripts test --watchAll=false src/lib/db.test.js` (single file, non-interactive) |
| Full suite command | `CI=true npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TEST-01 | `db.js` CRUD + `adjustAccountBalance`/`addTransaction`/`updateTransaction`/`deleteTransaction` transaction logic | unit | `CI=true npx react-scripts test --watchAll=false src/lib/db.test.js` | ❌ Wave 0 — this phase creates it |
| TEST-02 | `dateUtils.js` billing-cycle math, 29/30/31 across leap/non-leap | unit | `CI=true npx react-scripts test --watchAll=false src/lib/dateUtils.test.js` | ❌ Wave 0 — this phase creates it |

### Sampling Rate

- **Per task commit:** `CI=true npx react-scripts test --watchAll=false src/lib/db.test.js` or the `dateUtils.test.js` equivalent, whichever file the task touched
- **Per wave merge:** `CI=true npm test` (full suite — 13 existing test files must remain green alongside the 2 new ones)
- **Phase gate:** Full suite green before `/gsd-verify-work`, per the phase's success criteria ("every case passes")

### Wave 0 Gaps

- [ ] `src/lib/db.test.js` — covers TEST-01 (does not exist yet — created by this phase)
- [ ] `src/lib/dateUtils.test.js` — covers TEST-02 (does not exist yet — created by this phase)
- [ ] No shared fixtures/framework install needed — Jest, mocking primitives, and the fake-store pattern are all self-contained within each new test file (matching this codebase's existing "no shared `__fixtures__` directory" convention per `TESTING.md`)

## Security Domain

Not applicable — this phase adds test files only, touches zero production code paths, and introduces no new input surfaces, authentication, or data handling. No ASVS categories apply. `security_enforcement` config was not checked further since the phase's own scope (per CONTEXT.md: "No production code changes") makes this section inapplicable regardless of the flag's value.

## Sources

### Primary (HIGH confidence — verified by execution in this repo)
- `src/lib/db.js`, `src/lib/dateUtils.js` — read in full; every exported function's behavior documented above traces directly to a specific line/branch in these files
- `node_modules/react-scripts/scripts/utils/createJestConfig.js:68` — confirmed `resetMocks: true` hardcoded default
- Scratch test files (`src/lib/__scratch_mock_verify.test.js`, `src/lib/__scratch_dateutils_verify.test.js`, plus two debug files) — written, executed via `CI=true npx react-scripts test`, all passed (6/6 and 6/6), then deleted; `git status` confirmed clean tree afterward
- `.planning/codebase/TESTING.md`, `.planning/codebase/CONVENTIONS.md`, `.planning/codebase/CONCERNS.md` — existing codebase audit documents
- `src/lib/permissions.test.js`, `src/components/features/Vault/FamilyAccessList.test.js` — read as style references for this codebase's `describe`/`test`/mocking conventions
- `package.json` — verified installed versions of `firebase`, `@testing-library/*`, `react-scripts`

### Secondary (MEDIUM confidence)
- WebSearch: Jest `useFakeTimers`/`setSystemTime` guidance (geshan.com.np, dev.to/doctolib, codewithhugo.com) — general pattern confirmation, not project-specific; superseded here by the verified simpler Date-injection approach
- WebSearch: general Firestore-mocking approaches (firestore-jest-mock npm package, ITNEXT/Medium articles) — informed the design direction but no source provided a concrete `runTransaction` fake-store pattern; the pattern used in this research was designed and verified independently

### Tertiary (LOW confidence)
- None retained as load-bearing — all LOW-confidence web findings were either superseded by in-repo verification or excluded from the final recommendations.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new dependencies, all versions verified against `package.json`/npm registry
- Architecture (mock design): HIGH — the entire mock architecture was written and executed against the real `db.js`/`dateUtils.js` in this repo this session, not just researched
- Pitfalls: HIGH — the two most important pitfalls (`resetMocks: true`, transaction error propagation) were discovered and confirmed through actual failing/passing test runs, not inferred

**Research date:** 2026-07-11
**Valid until:** 2026-08-10 (30 days — stable, no fast-moving dependencies; re-verify if `react-scripts` or `firebase` major versions change before this phase executes)
