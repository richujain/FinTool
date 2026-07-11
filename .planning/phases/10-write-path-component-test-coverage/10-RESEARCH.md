# Phase 10: Write-Path Component Test Coverage - Research

**Researched:** 2026-07-11
**Domain:** React Testing Library + Jest testing of 4 stateful CRUD components (`AccountManager`, `TransactionFlyout`, `AddAssetFlyout`, `CategoryManager`) under Create React App's Jest preset, mocking `../../lib/db` directly
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **Mock boundary — mock `../../lib/db` module functions directly** (`jest.mock('../../lib/db')`), not Firestore itself. Confirmed by reading all 4 components: each imports specific named functions directly from `../../lib/db` (`addAccount`/`adjustAccountBalance`/`deleteAccount`, `addCategory`/`deleteCategory`, `addTransaction`/`updateTransaction`, `addAsset`/`addAssetPriceHistory`/`updateAsset`/`updateAssetHistory`) — never the Firestore SDK directly. This is the natural, simple mock boundary one layer above Phase 9's `db.js` tests, and matches this codebase's established "mock all external dependencies" convention (context hooks are already mocked this way in every existing component test).
- **`AccountManager`'s optimistic-delete-with-undo pattern (fake timers required).** Use `jest.useFakeTimers()` to test the full lifecycle, not just the immediate optimistic-hide. `AccountManager.js` (lines 18, 59, 83) implements a `pendingDeletes` Set + `setTimeout(5000)` undo pattern — flagged as a fragile area in `CONCERNS.md`. Testing must cover: (1) delete click immediately hides the account optimistically, (2) clicking "Undo" before the timer fires cancels it (`clearTimeout`) and the account reappears, without calling `deleteAccount`, (3) advancing fake timers past 5000ms without undo actually calls `deleteAccount`, (4) unmounting the component before the timer fires — **see the Critical Correction below; this case's expected outcome as originally worded in CONTEXT.md does not match verified current behavior.**
- **Scope confirmation: `uploadReceipt` still not applicable.** `TransactionFlyout.js`'s receipt field is a plain text `Input` bound to `receiptUrl` (a URL string the user types/pastes), not a file-upload widget. `uploadReceipt` (Firebase Storage) is not called by any of this phase's 4 components — confirmed by reading all 4 files' import blocks below.
- **Error-handling behavior: test what exists, don't fix it.** `CONCERNS.md` documents inconsistent error surfacing across these exact 4 components (some toast, some inline error state, some silent `console.error`). Fixing that standardization is explicitly Phase 11's scope (ERR-01/ERR-02). This phase's tests should assert whatever the *current* behavior actually is for each component.

### Claude's Discretion

- Exact test-case breakdown per component beyond the AccountManager undo pattern (e.g., how many form-validation edge cases per flyout) — left to the planner's judgment following this codebase's established smoke-test-plus-key-flows depth.

### Deferred Ideas (OUT OF SCOPE)

- Standardizing error-handling feedback across these 4 components — explicitly Phase 11's scope (ERR-01/ERR-02).

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| TEST-03 | `AccountManager.js` has test coverage for add/edit/delete accounts, balance adjustment, and the optimistic-delete-with-undo flow (including cleanup on unmount) | `## Architecture Patterns` (mock + fake-timer patterns, execution-verified) and `## Function-by-Function Test Plan` § AccountManager. **See `## Critical Correction to CONTEXT.md`** — the unmount case's actual verified behavior differs from what CONTEXT.md assumed; the test plan below reflects the verified truth. |
| TEST-04 | `TransactionFlyout.js` has test coverage for adding and editing transactions | `## Code Examples` (add-mode + edit-mode, execution-verified) and `## Function-by-Function Test Plan` § TransactionFlyout |
| TEST-05 | `AddAssetFlyout.js` has test coverage for adding and editing portfolio assets | `## Code Examples` (add-mode branching logic, execution-verified) and `## Function-by-Function Test Plan` § AddAssetFlyout |
| TEST-06 | `CategoryManager.js` has test coverage for category CRUD | `## Function-by-Function Test Plan` § CategoryManager, execution-verified including its own copy of the AccountManager undo/unmount fragility |

</phase_requirements>

## Summary

This phase adds four new co-located test files under `src/components/features/`. All four components share one mock boundary (`jest.mock('../../lib/db')`, automocked with no factory) plus the same context-hook-mocking convention already established by `FamilyAccessList.test.js` and `confirm-modal.test.js` in this repo. The core mocking mechanics carry forward identically from Phase 9's verified `resetMocks: true` finding: mock implementations must be (re)installed in `beforeEach`, not just once.

**Every claim below marked `[VERIFIED: executed in this repo]` was proven by writing scratch test files against the real, unmodified components in this repo, running them via `CI=true npx react-scripts test`, observing pass/fail, and then deleting the scratch files** (`git status` confirms a clean tree). This is not simulated or inferred — it is the actual, current runtime behavior of this codebase.

**The single most important finding this session, which corrects an assumption baked into CONTEXT.md:** CONTEXT.md's locked decision for the AccountManager undo pattern states the unmount test case should verify deletion "does not call `deleteAccount` after unmount." **This is factually wrong about the component's current behavior.** `AccountManager.js`'s `setTimeout` in `handleDelete` (line 59) has **no cleanup mechanism whatsoever** — no `useEffect` return, no `isMounted` ref, nothing tied to the component lifecycle. It is a bare closure-captured `setTimeout`. When the component unmounts before the 5-second timer fires, the timer **still fires and `deleteAccount` still gets called** — unmounting only stops React from being able to render the resulting state update; it does not cancel the pending Firestore delete. This was empirically verified for both `AccountManager` (deletes accounts) and `CategoryManager` (deletes categories, identical pattern) — see `## Critical Correction to CONTEXT.md` below. No exception was thrown and no console error was logged in either case; the deletion silently proceeds.

Beyond that correction, mocking `../../lib/db` directly (as opposed to Firestore) is simpler than Phase 9's approach because there is no `runTransaction` fake-store to build — every function under test here is a bare async call to an already-tested `db.js` function, so the component tests only need to assert *what arguments the mocked `db.js` function was called with*, not replicate any internal transaction logic (that correctness already lives in Phase 9's `db.test.js`).

**Primary recommendation:** For each of the 4 components, write `jest.mock('../../lib/db')` (automock, no factory — bare `jest.fn()`s for every named export) plus `jest.mock` for `../../context/FinanceContext`, `../../context/AuthContext`, and (for `AccountManager`/`CategoryManager`) `../../context/ToastContext`, matching `FamilyAccessList.test.js`'s established pattern exactly. Install `.mockResolvedValue(...)` on every `db.js` function used, inside `beforeEach`. Use `fireEvent` (not `userEvent`) to match 100% of this codebase's existing test style — no test file in this repo currently uses `@testing-library/user-event` despite it being installed, and the pinned version (`13.5.0`) predates the modern async `userEvent.setup()` API, so introducing it here would be inconsistent with established convention for no benefit. For AccountManager's/CategoryManager's undo lifecycle, use `jest.useFakeTimers()` scoped to a nested `describe` block with its own `beforeEach(() => jest.useFakeTimers())` / `afterEach(() => jest.useRealTimers())`, and capture the `onAction` callback passed to the mocked `addToast` to simulate clicking "Undo."

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Account/category/transaction/asset CRUD form UX (this phase's test subjects) | Browser / Client (React component tier) | — | All 4 components are pure client-side React components; they own form state, validation gating (`disabled` on submit buttons), and orchestrate calls into `db.js` — no server tier exists in this app (Firestore is the only backend, already covered by Phase 9) |
| Data-mutation calls (`addAccount`, `addTransaction`, etc.) | Data Layer (`src/lib/db.js`) | — | Already tested in isolation by Phase 9; this phase's components are pure *callers* of that layer, so tests here only need to assert correct call arguments, not re-verify `db.js`'s internal correctness |
| Optimistic UI state (`pendingDeletes` Set, 5s undo timer) | Browser / Client (component-local `useState`/`setTimeout`) | — | Lives entirely inside `AccountManager`/`CategoryManager`'s component closures; no context, no external state manager — must be tested via component rendering + fake timers, not via a data-layer test |
| Toast notification triggering | Browser / Client (`ToastContext` consumer) | — | `useToast()`'s `addToast` is called by the component under test but the actual toast *rendering* lives in `ToastProvider` (untested here — the components under test only need `useToast` mocked, per the established `FamilyAccessList.test.js` pattern) |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| jest | 27.5.1 (bundled via `react-scripts@5.0.1`) [VERIFIED: `npx react-scripts test --version` in this repo] | Test runner, `jest.fn`, `jest.mock`, `jest.useFakeTimers` | Already the only test runner in this codebase; identical to Phase 9 |
| @testing-library/react | 16.3.2 [VERIFIED: `npm ls @testing-library/react`] | `render`, `screen`, `fireEvent`, `waitFor`, `act` | Already installed and in active use (`FamilyAccessList.test.js`, `confirm-modal.test.js`); confirmed compatible with React 19.2.7 (installed) by the fact that all 13 existing test files pass today under this exact combination [VERIFIED: `CI=true npm test` — 15 suites, 109 tests, all passing] |
| @testing-library/jest-dom | ^6.9.1 [VERIFIED: package.json] | `.toBeInTheDocument()`, `.toHaveValue()`, etc. | Already installed, used by every existing component test |

### Supporting

None. No new dependencies needed — everything required (Jest fake timers, RTL, jest-dom) is already installed and already exercised by other test files in this repo.

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `fireEvent` for all interactions | `@testing-library/user-event` (installed at v13.5.0) | Not used anywhere in this codebase currently. v13.5.0 predates `userEvent.setup()` (introduced in v14) and has a different, synchronous-ish API — introducing it here would create two different interaction idioms in the same test suite for no functional benefit, since all interactions in these 4 components (button clicks, `<Input onChange>`, custom `<Select>` clicks) work correctly and were verified working with plain `fireEvent` |
| Automock (`jest.mock('../../lib/db')`, no factory) | Explicit factory (`jest.mock('../../lib/db', () => ({ addAccount: jest.fn(), ... }))`) | Automock is simpler here because — unlike Phase 9's `firebase/firestore` mock — there is no `runTransaction` callback logic to hand-write; every `db.js` export just needs to become a bare `jest.fn()` that resolves/rejects per test. Automock does this with zero boilerplate. A factory would only be needed if a function's mock needed a *default* non-trivial implementation shared across all tests, which is not the case here |
| Mocking `../../lib/db` | Mocking `firebase/firestore` (Phase 9's approach) | Locked out by CONTEXT.md — the components never import Firestore directly, so mocking one layer up (at `db.js`'s export boundary) is both correct and the simpler natural seam |

**Installation:** None required — no new packages.

## Package Legitimacy Audit

**Not applicable.** This phase adds test files only and installs zero new packages. All testing libraries (`jest` via `react-scripts`, `@testing-library/react`, `@testing-library/jest-dom`) are pre-existing dependencies already vetted and in active use.

## Architecture Patterns

### System Architecture Diagram

```
┌───────────────────────────────────────────────────────────────────┐
│  AccountManager.test.js / TransactionFlyout.test.js /              │
│  AddAssetFlyout.test.js / CategoryManager.test.js                  │
│  (Jest test files — this phase's deliverables)                     │
│                                                                       │
│  jest.mock('../../context/FinanceContext', ...) ─► useFinance()    │
│  jest.mock('../../context/AuthContext', ...)     ─► useAuth()      │
│  jest.mock('../../context/ToastContext', ...)    ─► useToast()     │
│    (only AccountManager/CategoryManager — the other 2 don't use it)│
│  jest.mock('../../lib/db')  ─► automock: every named export        │
│    becomes a bare jest.fn(), resolving to undefined by default     │
│                                                                       │
│  beforeEach(): install .mockResolvedValue(...) on every db.js fn   │
│    used by this component (required — CRA sets resetMocks: true,   │
│    wipes implementations before EVERY test, per Phase 9 finding)   │
│         │                                                            │
│         ▼                                                            │
│  test('...', async () => {                                          │
│    render(<AccountManager />);               ← mount (isOpen=false)│
│    fireEvent.click(screen.getByText('Manage Accounts'));  ← open   │
│    fireEvent.change(amountInput, {...});      ← fill form          │
│    fireEvent.click(screen.getByText('Add Account'));  ← submit     │
│    await waitFor(() => expect(db.addAccount).toHaveBeenCalledWith( │
│      expect.objectContaining({ uid, name, type, currentBalance })  │
│    ));                                        ← assert call shape  │
│  });                                                                 │
└───────────────────────────────────────────────────────────────────┘
         │  imports (real, unmocked)
         ▼
┌───────────────────────────────────────────────────────────────────┐
│  src/components/features/{Account,Transaction,AddAsset,Category}*  │
│  (module under test — NOT modified this phase)                     │
│                                                                       │
│  Real form-state logic, validation gating, and the exact db.js     │
│  call sequence (e.g. AddAssetFlyout's addAsset -> addAssetPrice-   │
│  History -> [conditionally] updateAsset chain) executes for real   │
│  — this is what the test is actually verifying                     │
└───────────────────────────────────────────────────────────────────┘
```

```
┌───────────────────────────────────────────────────────────────────┐
│  AccountManager's / CategoryManager's undo-lifecycle sub-suite      │
│                                                                       │
│  describe('optimistic delete with undo', () => {                   │
│    beforeEach(() => jest.useFakeTimers());                         │
│    afterEach(() => jest.useRealTimers());                          │
│                                                                       │
│    test('undo cancels the pending delete', () => {                 │
│      render + open + click trash icon                              │
│        -> pendingDeletes Set gains the id (optimistic hide)        │
│        -> addToast({ onAction, ... }) called once (mocked)         │
│      act(() => mockAddToast.mock.calls[0][0].onAction());  ◄── the │
│        component's own onAction closure captured off the mock's   │
│        recorded call args — this IS the "click Undo" simulation,  │
│        since the real ToastProvider is never rendered              │
│      -> account reappears; advancing timers 5000ms afterward       │
│         never calls deleteAccount (clearTimeout ran inside onAction)│
│    });                                                              │
│                                                                       │
│    test('timer fires without undo -> deleteAccount called', ...)   │
│                                                                       │
│    test('unmount before timer fires -> deleteAccount STILL called', │
│      ...)   ◄── verified truth, NOT "not called" (see Critical     │
│                 Correction below)                                   │
│  });                                                                 │
└───────────────────────────────────────────────────────────────────┘
```

### Recommended Project Structure

```
src/components/features/
├── AccountManager.js              # unchanged — module under test
├── AccountManager.test.js         # NEW — this phase
├── TransactionFlyout.js           # unchanged — module under test
├── TransactionFlyout.test.js      # NEW — this phase
├── AddAssetFlyout.js              # unchanged — module under test
├── AddAssetFlyout.test.js         # NEW — this phase
├── CategoryManager.js             # unchanged — module under test
├── CategoryManager.test.js        # NEW — this phase
└── Vault/FamilyAccessList.test.js # existing — style reference (context-hook mocking, describe structure)
```

All 4 new files are co-located with their module under test, matching every existing test file in the repo.

### Pattern 1: Automocking `../../lib/db` with per-test `beforeEach` reinstallation

**What:** `jest.mock('../../lib/db')` with **no factory function**. Jest's automocker walks the real module's exports and replaces every function with a `jest.fn()` returning `undefined`. Then, in `beforeEach`, call `.mockResolvedValue(...)` (or `.mockRejectedValue(...)` for error-path tests) on each function this component actually calls.

**When to use:** Every one of this phase's 4 test files.

**Why not a factory (unlike Phase 9's `firebase/firestore` mock)?** Phase 9 needed a factory because `runTransaction`'s mock required real read-then-write logic against a fake store. Here, every `db.js` export used by these 4 components is a simple async call with no logic to replicate inside the mock — the component just needs to see *some* promise resolve/reject, then the test asserts on the *arguments* the real `db.js` function was called with. Automock removes the boilerplate of manually declaring every export in a factory object.

**Example (execution-verified in this repo):**
```javascript
// Source: hand-written, verified by running `CI=true npx react-scripts test`
// against this exact AccountManager.js in this repo (scratch file, then deleted)
import { render, screen, fireEvent, act } from '@testing-library/react';
import AccountManager from './AccountManager';

const mockUseFinance = jest.fn();
jest.mock('../../context/FinanceContext', () => ({
  useFinance: () => mockUseFinance(),
}));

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

const baseAccount = { id: 'acct-1', name: 'Primary Checking', type: 'checking', currentBalance: 100 };

function setup(accounts = [baseAccount]) {
  mockUseFinance.mockReturnValue({ accounts });
  mockUseAuth.mockReturnValue({ currentUser: { uid: 'u1' } });
  const utils = render(<AccountManager />);
  fireEvent.click(screen.getByText('Manage Accounts')); // opens the Sheet
  return utils;
}

beforeEach(() => {
  mockAddToast.mockClear();
  // MUST be reinstalled here every test — resetMocks:true wipes these
  // (Phase 9's verified pitfall, confirmed identically true one layer up).
  db.addAccount.mockResolvedValue(undefined);
  db.deleteAccount.mockResolvedValue(undefined);
  db.adjustAccountBalance.mockResolvedValue(undefined);
});
```

**Confidence: HIGH — [VERIFIED: executed in this repo].** A scratch `beforeEach`-reinstallation probe test (calling `db.addAccount` directly as the *second* test in the file, after a first test that also used it) passed, confirming the automock + `beforeEach` reinstallation pattern survives `resetMocks: true` identically to Phase 9's factory-based approach.

### Pattern 2: Simulating "click Undo" without rendering the real `ToastProvider`

**What:** Because `useToast` is mocked (per the established `FamilyAccessList.test.js` pattern — no real `ToastProvider` is rendered), the toast UI itself never appears in the test DOM. The component's own `onAction` callback (the one it passes as a property of the object argument to `addToast(...)`) is captured directly from the mock's recorded call arguments: `mockAddToast.mock.calls[0][0].onAction`. Invoking that captured function *is* "clicking Undo" — it runs the exact same code path the real toast's UNDO button would have triggered.

**When to use:** Any test asserting the undo-cancels-the-timer behavior in `AccountManager.test.js` or `CategoryManager.test.js`.

**Example (execution-verified in this repo):**
```javascript
describe('undo-delete lifecycle with fake timers', () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  test('optimistic hide -> undo cancels timer -> deleteAccount never called', () => {
    setup();
    const trashBtn = document.querySelector('.hover\\:text-red-500');
    fireEvent.click(trashBtn);

    expect(screen.queryByText('Primary Checking')).not.toBeInTheDocument(); // optimistic hide
    expect(mockAddToast).toHaveBeenCalledTimes(1);
    const { onAction } = mockAddToast.mock.calls[0][0];

    act(() => { onAction(); }); // simulate clicking UNDO

    expect(screen.getByText('Primary Checking')).toBeInTheDocument(); // reappeared

    act(() => { jest.advanceTimersByTime(5000); });

    expect(db.deleteAccount).not.toHaveBeenCalled();
  });

  test('optimistic hide -> timer fires without undo -> deleteAccount called', async () => {
    setup();
    const trashBtn = document.querySelector('.hover\\:text-red-500');
    fireEvent.click(trashBtn);

    expect(screen.queryByText('Primary Checking')).not.toBeInTheDocument();

    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve(); // flush the timer callback's internal await deleteAccount(id)
      await Promise.resolve(); // flush the subsequent setPendingDeletes state update
    });

    expect(db.deleteAccount).toHaveBeenCalledWith('acct-1');
  });
});
```

**Anti-pattern to avoid — selecting elements by icon-adjacent CSS class without escaping the colon:** The trash button has no accessible name (`<Trash2>` icon only, no `aria-label`). `document.querySelector('.hover\\:text-red-500')` (double-backslash in the JS string literal, producing a single backslash in the actual CSS selector) is required because Tailwind's `hover:` variant classes contain a literal colon, which is a CSS pseudo-class delimiter and must be escaped in `querySelector`. **[VERIFIED: executed in this repo]** — using an un-escaped selector or `getAllByRole('button')[N]` index-based selection is fragile to DOM ordering changes; the escaped-class selector is the most direct match to what's actually in the DOM.

**Second anti-pattern discovered empirically — text collision with the account-type dropdown:** An early version of this exact scratch test used the account name `"Checking"` and asserted `screen.queryByText('Checking')` to confirm the optimistic hide. **This assertion passed even when the account was still visible**, because `AccountManager`'s own "Add Account" form has a `<Select>` for account **type** that defaults to `'checking'` and renders the exact capitalized text `"Checking"` in its `SelectValue` (line ~208: `newType.charAt(0).toUpperCase() + newType.slice(1)`). **[VERIFIED: executed in this repo — a scratch test with account name `"Checking"` failed to detect the account was still rendered, because `getByText`/`queryByText` matched the *form's* "Checking" text node instead.]** **Recommendation: use a test fixture account name that shares no exact-text overlap with UI chrome** (e.g., `"Primary Checking"`, not `"Checking"`) to avoid this false-negative.

### Pattern 3: Form interaction via `fireEvent` + `getByLabelText`

**What:** All 4 components use `<Label htmlFor="fieldId">` + `<Input id="fieldId">` pairs, so `screen.getByLabelText('Amount')`, `getByLabelText('Asset Name')`, etc. reliably resolve the correct input. `fireEvent.change(input, { target: { value } })` sets the value; the component's own controlled `onChange` handler updates state exactly as in the browser.

**When to use:** Every form field across all 4 components.

**Example (execution-verified in this repo — `TransactionFlyout` add-mode):**
```javascript
test('add-mode: filling amount and submitting calls addTransaction with expected shape', async () => {
  render(<TransactionFlyout />);
  fireEvent.click(screen.getByText('New Transaction'));

  fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '42.50' } });
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-01-15' } });

  fireEvent.click(screen.getByText('Save Transaction'));

  await waitFor(() => expect(db.addTransaction).toHaveBeenCalledTimes(1));
  expect(db.addTransaction).toHaveBeenCalledWith(expect.objectContaining({
    uid: 'u1', amount: 42.5, type: 'expense',
    accountId: 'acct-1',      // auto-selected from accounts[0] via the component's own useEffect
    categoryId: 'cat-exp-1',  // auto-selected: first category matching type==='expense'
    date: '2026-01-15',
  }));
});
```

**Edit-mode (verified):**
```javascript
test('edit-mode: initialTx pre-fills fields and submit calls updateTransaction not addTransaction', async () => {
  const initialTx = { id: 'tx-1', amount: 10, type: 'expense', categoryId: 'cat-exp-1',
    accountId: 'acct-1', date: '2026-01-01', description: 'old', receiptUrl: '' };
  render(<TransactionFlyout initialTx={initialTx} open={true} onOpenChange={() => {}} />);

  expect(screen.getByLabelText('Amount')).toHaveValue(10);
  expect(screen.getByText('Update Transaction')).toBeInTheDocument();

  fireEvent.click(screen.getByText('Update Transaction'));

  await waitFor(() => expect(db.updateTransaction).toHaveBeenCalledTimes(1));
  expect(db.addTransaction).not.toHaveBeenCalled();
});
```

**Note on `open`/`onOpenChange` props:** `TransactionFlyout` and `AddAssetFlyout` both support a "controlled" mode (`open`/`onOpenChange` passed as props, e.g. when opened for editing from a list row elsewhere in the app) in addition to their own internal `localIsOpen` state (used when rendered standalone with the "New Transaction"/"Add Asset" trigger button). Edit-mode tests should render with `open={true} onOpenChange={jest.fn()}` directly (skipping the trigger-button click), since that's how the real app invokes edit mode. **[VERIFIED: executed in this repo]**

### Pattern 4: Custom `<Select>` component interaction (not Radix — plain `useState`-backed)

**What:** `src/components/ui/select.js` is a hand-rolled component (NOT `@radix-ui/react-select`, despite that package being installed in `package.json` — it is unused by this custom implementation). `SelectTrigger` is a plain `<button onClick={() => setOpen(!open)}>`; `SelectItem` is a plain `<div onClick={() => onValueChange(value); setOpen(false)}>`. Opening/selecting requires only `fireEvent.click` on the trigger button, then `fireEvent.click` on the desired `SelectItem`'s rendered text — no Radix portal, no `pointer-events` polyfill, no async `waitFor` needed to open the dropdown (mount is synchronous; only the *close* transition is animated via `framer-motion`'s `AnimatePresence`, which does not block the open-and-click round trip under `fireEvent`).

**When to use:** Any test needing to change the Account/Category/Asset-Category `<Select>` away from its default value (e.g., testing `AddAssetFlyout`'s category picker, or `TransactionFlyout`'s account/category pickers beyond their auto-selected defaults).

**Confidence: HIGH — [VERIFIED: read `src/components/ui/select.js` in full; confirmed no Radix usage despite the installed `@radix-ui/react-select` dependency].** Note: `@radix-ui/react-dialog`, `@radix-ui/react-label`, and `@radix-ui/react-slot` are also installed but `Sheet`/`Dialog`/`Label`/`Button` in this codebase are all hand-rolled (see `src/components/ui/sheet.js`, `dialog.js`) — the Radix packages appear to be unused leftovers from scaffolding. This means **no Radix-specific testing workarounds (portal queries, `pointer-events: none` overrides, `hasPointerCapture` polyfills) are needed anywhere in this phase.**

### Anti-Patterns to Avoid

- **Setting `mockResolvedValue` only once, outside `beforeEach`:** Fails identically to Phase 9's finding — `resetMocks: true` wipes it before the 2nd test. Always reinstall in `beforeEach`.
- **Using an account/category/asset/transaction fixture name that exactly matches other rendered UI text** (see Pattern 2's "Checking" collision above) — causes false-negative `queryByText(...).not.toBeInTheDocument()` assertions that silently pass for the wrong reason.
- **Asserting the unmount-before-timer-fires case expects `deleteAccount` NOT to be called** — this is the corrected understanding; see `## Critical Correction to CONTEXT.md` below. The verified-true assertion is the opposite.
- **Introducing `@testing-library/user-event` for these 4 files while every other test in the repo uses `fireEvent`** — inconsistent with established convention (see Alternatives Considered) and the installed v13.5.0 has an awkward pre-v14 API that doesn't match modern examples found in current documentation.

## Critical Correction to CONTEXT.md

> **This section exists because empirical verification in this repo contradicted a locked decision's assumed outcome.** CONTEXT.md's AccountManager undo-pattern decision (case 4) states the test should verify "unmounting the component before the timer fires does not throw and does not call `deleteAccount` after unmount." **The "does not call `deleteAccount`" half of that sentence is factually incorrect** about the component's current, unmodified behavior. The "does not throw" half is correct.

**What was verified [VERIFIED: executed in this repo, twice — once for `AccountManager`/`deleteAccount`, once for `CategoryManager`/`deleteCategory`, identical result both times]:**

1. Render the component, open it, click delete on an item (starts the `setTimeout(5000)`, adds the id to `pendingDeletes`).
2. Call RTL's `unmount()` (the function returned from `render()`).
3. Advance fake timers past 5000ms inside `act()`, flushing the timer's internal `await deleteAccount(id)` / `await deleteCategory(id)` call with two flushed microtask ticks (`await Promise.resolve()` x2).
4. **Result: `deleteAccount`/`deleteCategory` WAS called with the correct id.** No exception was thrown (confirmed via `try/catch` wrapping the `act()` call). No `console.error` was logged (confirmed via a `jest.spyOn(console, 'error')` spy that recorded zero calls).

**Root cause:** `AccountManager.js`'s `handleDelete` (and `CategoryManager.js`'s identical `handleDelete`) creates a bare `setTimeout` with **no cleanup path tied to the component's lifecycle** — no `useEffect` return function, no `isMounted` ref check inside the timer callback, nothing. Once `setTimeout` is scheduled, it belongs to the JS event loop, not to React; unmounting the component does not (and cannot, without explicit cleanup code) cancel it. The only way to cancel the timer is calling `clearTimeout(timer)`, which currently only happens inside the toast's `onAction` (the "Undo" click handler) — never on unmount.

**This is the exact fragility `CONCERNS.md` predicted** ("if the component unmounts before the timer fires... the timer/toast `onAction` closure may reference stale state") — now confirmed as true, and more specifically characterized: the risk isn't a *stale-state crash*, it's a **silent, un-cancelable delete that proceeds after the user has navigated away**, with the `setPendingDeletes` state updates afterward becoming harmless no-ops on the unmounted fiber (React 19 does not warn or throw for this).

**Recommendation for the planner:** Write the unmount test case asserting the **verified-true** outcome:
```javascript
test('unmounting before the timer fires does not throw, but the delete still proceeds ' +
     '(documents the current un-cancelable-timer gap flagged in CONCERNS.md — not fixed this phase)', async () => {
  const { unmount } = setup();
  const trashBtn = document.querySelector('.hover\\:text-red-500');
  fireEvent.click(trashBtn);

  expect(() => unmount()).not.toThrow();

  await act(async () => {
    jest.advanceTimersByTime(5000);
    await Promise.resolve();
    await Promise.resolve();
  });

  expect(db.deleteAccount).toHaveBeenCalledWith('acct-1'); // NOT .not.toHaveBeenCalled()
});
```
This is fully consistent with CONTEXT.md's own overarching principle ("test CURRENT error-handling behavior as-is... do NOT fix/standardize it, that's Phase 11's job" — and by extension, this phase's own "zero production code changes" framing) — it just requires correcting the *expected outcome* of one sub-case to match reality rather than the original assumption. No production code changes are implied or required; this is purely a test-assertion-direction correction discovered before any test was written, which is exactly what research is for.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Verifying `db.js`'s internal transaction/balance-math correctness | Re-testing `adjustAccountBalance`'s balance arithmetic, `updateTransaction`'s cross-account reversal logic, etc. from within these component tests | Assert only that the component called the right `db.js` function with the right arguments (`expect(db.adjustAccountBalance).toHaveBeenCalledWith(acc.id, acc.currentBalance, newBal, user.uid)`) | Phase 9's `db.test.js` already owns and verifies that logic in isolation with a real fake-transaction-store. Duplicating it here would test the same logic twice and couple component tests to `db.js`'s internals unnecessarily |
| Simulating a real toast UI to test the undo flow | Rendering the real `ToastProvider` and clicking a real DOM "UNDO" button | Mock `useToast` (per Pattern 2) and invoke the captured `onAction` callback directly | Matches the established `FamilyAccessList.test.js` convention exactly; the toast UI itself is not part of any of these 4 components' contract — it's a separate concern owned by `ToastContext.js`, untested here by design |
| Custom `<Select>` dropdown interaction helpers | A generic "select-dropdown-option" test utility function | Plain `fireEvent.click` on the trigger button then the target `SelectItem` (Pattern 4) | The component is a two-click plain DOM interaction with no async/portal complexity — no helper abstraction is warranted for something this simple |

**Key insight:** Every one of these 4 components is a thin, fully client-side orchestration layer over the already-tested `db.js` — the test effort belongs entirely in "did the component call the right function with the right shape, in the right order, under the right conditions" rather than re-deriving business logic that lives (and is tested) elsewhere.

## Function-by-Function Test Plan

### AccountManager.test.js (TEST-03)

| Scenario | Required assertions |
|----------|---------------------|
| Add account (happy path) | Fill name + balance, submit; `addAccount` called with `{ uid, name: trimmed, type, currentBalance: Number(...) }`; form resets (`newName`/`newBalance` cleared) and Sheet closes (`isOpen` false) afterward |
| Add account — submit disabled until name + balance both present | `<Button type="submit" disabled={loading \|\| !newName.trim() \|\| !newBalance}>` — assert the button is `disabled` when either field is empty, enabled when both are filled |
| Add account — failure path (current behavior, don't fix) | `addAccount` rejects → inline error div renders `"Failed to add account: " + err.message` (not a toast) — matches `CONCERNS.md`'s documented inline-error pattern for this specific handler |
| Balance adjustment (edit mode) — happy path | Click the edit-balance icon, change the balance input, click the check icon; `adjustAccountBalance` called with `(acc.id, acc.currentBalance, newBal, user.uid)`; `editingId` resets to `null` afterward (edit UI closes) |
| Balance adjustment — no-op when value unchanged | Enter the SAME balance value and confirm; `adjustAccountBalance` is NOT called (component's own `if (newBal !== acc.currentBalance)` guard, line 104) |
| Balance adjustment — invalid input (`NaN` or empty) | Enter a non-numeric string, confirm; `adjustAccountBalance` NOT called; `editingId` still resets to `null` (component's own early-return guard, line 99-102) |
| **Balance adjustment — silent failure (documented gap, CONCERNS.md, do NOT fix)** | `adjustAccountBalance` rejects; `editingId` still resets to `null`; **no error UI of any kind appears** — this is the exact "Known Bug" CONCERNS.md documents; the test should assert absence of any user-facing error indicator, positively documenting the gap for Phase 11 (ERR-01) to fix later |
| Cancel edit | Click the X icon while editing; `adjustAccountBalance` NOT called; `editingId` resets to `null` |
| Delete — optimistic hide | Click trash icon; account immediately disappears from the list (before any timer advancement); `addToast` called once with `message: 'Account deleted.'`, `actionLabel: 'UNDO'`, `duration: 5000`, and an `onAction` function |
| Delete — undo cancels | Capture `onAction` from the `addToast` mock call, invoke it; account reappears; advancing fake timers 5000ms afterward does NOT call `deleteAccount` |
| Delete — timer fires without undo | Advance fake timers 5000ms without invoking `onAction`; `deleteAccount` called with the correct id |
| **Delete — unmount before timer fires (verified truth, see Critical Correction)** | Unmount does not throw; advancing fake timers 5000ms afterward STILL calls `deleteAccount` with the correct id — this documents the current un-cancelable-timer gap, it does NOT assert the delete was prevented |
| Empty state | `accounts` prop is `[]` (all filtered out or genuinely empty) → "No accounts found" placeholder text renders |

### TransactionFlyout.test.js (TEST-04)

| Scenario | Required assertions |
|----------|---------------------|
| Add transaction (happy path, expense) | Fill amount + date (account/category auto-selected via the component's own `useEffect` — `accounts[0]`, first category matching `type`), submit; `addTransaction` called with `{ uid, amount: Number(...), type: 'expense', categoryId, accountId, date, description: trimmed, receiptUrl: trimmed-or-null }` |
| Add transaction — income type toggle | Click the "Income" pill button; `type` switches to `'income'`; `categoryId` re-auto-selects to the first `type === 'income'` category (component's own `onClick` handler, line 212-216) |
| Add transaction — receiptUrl is a plain text field, never touches `uploadReceipt` | Type a URL into the "Receipt / Document URL" input; assert `receiptUrl` is passed through as a plain string in the `addTransaction` call payload; confirm no `uploadReceipt`-related import or call exists anywhere in this file (already confirmed by reading the source — reassert via `expect(db.uploadReceipt).toBeUndefined()` is unnecessary since it's not even imported by the component, but the test file itself should never reference or mock it) |
| Edit transaction (happy path) | Render with `initialTx` + `open={true}` + `onOpenChange`; fields pre-fill from `initialTx` (assert via `.toHaveValue(...)`); submit calls `updateTransaction(initialTx.id, initialTx, newTxData)`, NOT `addTransaction` |
| No accounts state | `accounts: []` → the "Please add a Bank or Wallet Account first" placeholder renders instead of the form |
| Submit disabled until amount + accountId present | Assert `disabled` attribute state before/after filling the amount field |
| Duplicate-bill warning dialog (add-mode only) | Seed `recurringBills` with a bill whose `name` is a substring of the typed `description` and `lastPaidDate` falls in the current month/year (monthly) or year (annually); submitting shows the `AlertTriangle` warning `Dialog` instead of immediately calling `addTransaction`; clicking "Yes, Proceed" then calls `addTransaction` with the pending data; clicking "Cancel" closes the dialog without calling `addTransaction` |
| Failure path (current behavior, don't fix) | `addTransaction` rejects → inline error div renders `"Failed to add transaction: " + err.message` |

### AddAssetFlyout.test.js (TEST-05)

| Scenario | Required assertions |
|----------|---------------------|
| Add asset — no `currentValue` provided | Fill name/initialValue/purchaseDate only, submit; call order: `addAsset({ uid, name, ticker, category })` → `addAssetPriceHistory(assetId, initialValue, purchaseDate, uid)` (called exactly once) → `updateAsset(assetId, { currentValue: Number(initialValue) })` — i.e. `currentValue` defaults to `initialValue` when not separately provided (component logic, line 139-144) |
| Add asset — `currentValue` differs from `initialValue` | Fill `currentValue` with a different number; a SECOND `addAssetPriceHistory` call is made for *today's date* with the current value (line 131-138), then `updateAsset(assetId, { currentValue: Number(currentValue) })` — assert `addAssetPriceHistory` called exactly twice total |
| Add asset — ticker uppercased | Type a lowercase ticker (e.g. `"aapl"`); assert `addAsset` receives `ticker: 'AAPL'` (component's own `.toUpperCase()` call, line 124) |
| Edit asset — happy path (details only, no history change) | Render with `initialAsset` + matching `assetHistory` seed data + `open={true}`; fields pre-fill (name/ticker/category/initialValue/purchaseDate from the first history entry, per lines 54-68); submit calls `updateAsset(initialAsset.id, { name, ticker, category, currentValue })`; if `initialHistoryId` was set, also calls `updateAssetHistory(initialHistoryId, { value, date })` |
| Edit asset — `currentValue` provided and different from last recorded value | A new `addAssetPriceHistory` call for today's date is made (component's own dedup guard at line 108-116: only logs if `!lastEntry \|\| lastEntry.value !== Number(currentValue) \|\| lastEntry.date !== todayStr`) |
| Edit asset — `currentValue` unchanged from last recorded value (same value AND same date) | No extra `addAssetPriceHistory` call is made — assert `addAssetPriceHistory` NOT called in this specific case, documenting the dedup guard's behavior |
| Submit disabled — add-mode requires `initialValue` + `purchaseDate`; edit-mode does not | Per line 86: `if (!initialAsset && (!initialValue || !purchaseDate)) return;` — a test should confirm add-mode blocks submission without those fields, while edit-mode's `handleSubmit` guard only requires `name` + `category` |
| Failure path (current behavior, don't fix) | Any `db.js` call rejects → inline error div renders `"Failed to save asset: " + err.message` |

### CategoryManager.test.js (TEST-06)

| Scenario | Required assertions |
|----------|---------------------|
| Add category — expense type (default) | Fill name, submit with the default `expense` radio selected; `addCategory` called with `{ uid, name: trimmed, type: 'expense', color: '#ef4444', icon: 'Tag' }` — assert the exact hardcoded color/icon defaults from component lines 34-36 |
| Add category — income type | Click the "Income" radio, fill name, submit; `addCategory` called with `type: 'income', color: '#10b981'` |
| Add category — submit disabled until name non-empty | `disabled={loading \|\| !newCatName.trim()}` |
| Delete — optimistic hide + undo lifecycle | Identical 4-case pattern to `AccountManager` (optimistic hide, undo cancels, timer fires without undo, unmount-still-deletes) — `CategoryManager.js`'s `handleDelete` (lines 48-84) is **structurally identical** to `AccountManager.js`'s, confirmed by reading both files side-by-side and empirically verifying the same unmount-still-deletes outcome for `deleteCategory` |
| Failure path (current behavior, don't fix) | `addCategory` rejects → inline error div renders `"Failed to add category: " + err.message` |
| Empty state | `categories: []` → "No categories found" placeholder text renders |

> **Note on CategoryManager's undo lifecycle depth:** TEST-06's success criterion only requires "category CRUD" (no explicit undo-lifecycle mention, unlike TEST-03's explicit callout for AccountManager). Given the two components share byte-for-byte identical `handleDelete` logic, and per CONTEXT.md's "Claude's Discretion" allowance for coverage-depth judgment, the recommendation is to give `CategoryManager` at minimum the optimistic-hide + timer-fires-delete cases (2 of the 4), with the undo-cancels and unmount cases optional/lower-priority if the planner needs to trim scope — but including all 4 is low-marginal-cost since the pattern and assertions are a near-exact copy of `AccountManager`'s already-written suite.

## Common Pitfalls

### Pitfall 1: `resetMocks: true` strips automocked implementations exactly like Phase 9's factory-based mocks

**What goes wrong:** `db.addAccount.mockResolvedValue(undefined)` set in one test (or worse, at module scope) silently stops working on the next test, causing `TypeError: Cannot read properties of undefined` or a promise that resolves to `undefined` when a specific value was expected (e.g. `addAsset` returning an id string).

**Why it happens:** Identical root cause to Phase 9's finding — `react-scripts`' bundled Jest config hardcodes `resetMocks: true`.

**How to avoid:** Install every `.mockResolvedValue`/`.mockRejectedValue` inside `beforeEach`, never at module scope or inside a single test expecting it to persist.

**Confidence: HIGH — [VERIFIED: executed in this repo]**, confirmed via a dedicated 2nd-test-in-file probe.

### Pitfall 2: Text-content collisions between test fixture data and static UI chrome

**What goes wrong:** Using an account/category name that happens to exactly match other static text rendered by the same component (e.g., an account literally named `"Checking"` colliding with the account-type `<Select>`'s default displayed value, also `"Checking"`) causes `queryByText`/`getByText` assertions to silently match the wrong element, producing false-negative "still not in the document" results that mask real bugs.

**Why it happens:** RTL's `getByText`/`queryByText` match any text node with that exact (normalized) content, not a specific DOM location — if two different pieces of UI happen to render the same string, both match.

**How to avoid:** Choose fixture names/values that don't collide with static labels, placeholders, dropdown defaults, or button text rendered elsewhere in the same component (e.g. `"Primary Checking"` instead of bare `"Checking"`; `"Rent"` is safe since no other UI text in `CategoryManager` says "Rent"). When in doubt, scope the query more narrowly (e.g., `within(listItemContainer).getByText(...)`) rather than a document-wide `getByText`.

**Confidence: HIGH — [VERIFIED: executed in this repo]** — this exact collision was hit and diagnosed during this research session's `AccountManager` scratch verification.

### Pitfall 3: The AccountManager/CategoryManager unmount case's expected outcome (see Critical Correction above)

**What goes wrong:** Writing the unmount test case with `expect(db.deleteAccount).not.toHaveBeenCalled()` (as CONTEXT.md's original wording implies) produces a test that FAILS against the real, current, unmodified component — not because the test is broken, but because the assumption about current behavior was wrong.

**How to avoid:** Write the assertion as `expect(db.deleteAccount).toHaveBeenCalledWith(...)` (verified-true direction) per the Critical Correction section. Do not "fix" the component to make the original assumption true — that would violate this phase's "zero production code changes" scope and duplicate Phase 11's territory.

**Confidence: HIGH — [VERIFIED: executed in this repo, for both AccountManager and CategoryManager]**

### Pitfall 4: Selecting the delete/trash button requires an escaped CSS class selector (no accessible name available)

**What goes wrong:** `screen.getByRole('button', { name: /delete/i })` or similar accessible-name-based queries fail because the trash button has no `aria-label`, no visible text — only a `<Trash2>` icon.

**How to avoid:** Use `document.querySelector('.hover\\:text-red-500')` (escaped colon) as the most direct, unambiguous selector matching the actual rendered class list, OR — if multiple items are rendered in the same test — scope via `within(listItemContainer).container.querySelector(...)` per item.

**Confidence: HIGH — [VERIFIED: executed in this repo]**

### Pitfall 5: `jest.useFakeTimers()` + async `await deleteAccount(id)` inside the timer callback needs explicit microtask flushing

**What goes wrong:** After `act(() => jest.advanceTimersByTime(5000))`, the mocked `deleteAccount` may not show as called yet, because the real `setTimeout` callback in `AccountManager.js` is itself `async` and does `await deleteAccount(id)` — advancing the fake timer only fires the callback's *synchronous* start; the `await` inside still needs real microtask queue turns to resolve.

**How to avoid:** Wrap the timer advancement in `await act(async () => { jest.advanceTimersByTime(5000); await Promise.resolve(); await Promise.resolve(); })` — two flushed microtask ticks were sufficient in this repo's verified tests (one for the `await deleteAccount(id)` mock promise to resolve, one for the subsequent `setPendingDeletes` state update's effects to settle). A single `await Promise.resolve()` was tested and found insufficient in early iterations of this pattern during verification.

**Confidence: HIGH — [VERIFIED: executed in this repo]**

## Code Examples

All examples below were executed against the real, unmodified components in this repo this session (scratch files, not committed) and are copy-paste-ready starting points.

### AddAssetFlyout: full add-mode branching verification

```javascript
// Source: hand-written and execution-verified in this repo, 2026-07-11
jest.mock('../../lib/db');
const db = require('../../lib/db');

beforeEach(() => {
  db.addAsset.mockResolvedValue('new-asset-id');
  db.addAssetPriceHistory.mockResolvedValue(undefined);
  db.updateAsset.mockResolvedValue(undefined);
});

test('currentValue differs from initialValue: logs a SECOND price-history entry for today + updateAsset with currentValue', async () => {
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
```

### CategoryManager: default color/icon assertion

```javascript
// Source: hand-written and execution-verified in this repo, 2026-07-11
test('add category calls addCategory with expected color/icon defaults for expense type', async () => {
  mockUseFinance.mockReturnValue({ categories: [] });
  render(<CategoryManager />);
  fireEvent.click(screen.getByText('Manage Categories'));

  fireEvent.change(screen.getByLabelText('New Category'), { target: { value: 'Groceries' } });
  fireEvent.click(screen.getByText('Add Category'));

  await waitFor(() => expect(db.addCategory).toHaveBeenCalledWith({
    uid: 'u1', name: 'Groceries', type: 'expense', color: '#ef4444', icon: 'Tag',
  }));
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|---------------|--------|
| Mocking Firestore directly at the component level | Mocking the app's own `db.js` data-access layer one level above Firestore | This phase's locked decision (not an industry-wide "change," but a deliberate architectural choice for this codebase) | Component tests become simpler and more stable — they don't need to know anything about Firestore's SDK shape, only about `db.js`'s own function signatures, which change far less often |

**Deprecated/outdated:** N/A — no legacy testing patterns exist in this codebase for these components (no test files existed for them before this phase).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `jest.useFakeTimers()`'s default mode in Jest 27.5.1 does not meaningfully interfere with `framer-motion`'s `requestAnimationFrame`-driven `AnimatePresence` transitions in a way that breaks these tests | `## Common Pitfalls` (implicit), `## Architecture Patterns` | Low — empirically, all fake-timer scratch tests passed cleanly including ones that rendered `Sheet`/toast components using `AnimatePresence`; no rAF-related failures or hangs were observed in any of the verified scratch runs. If a future edge case does surface rAF-related flakiness, the fix is scoping `jest.useFakeTimers({ doNotFake: ['requestAnimationFrame'] })` (Jest 27 supports the `doNotFake` option) |

**All load-bearing claims in this research (the automock + `beforeEach` pattern, the fake-timer undo lifecycle, the Critical Correction regarding unmount behavior, the form-interaction patterns for all 4 components) were empirically verified by executing test code against the actual, unmodified components in this repo this session — not assumed from training data.**

## Open Questions

1. **Should `CategoryManager`'s undo-lifecycle test depth match `AccountManager`'s full 4-case treatment, or a lighter 2-case smoke version?**
   - What we know: TEST-06's success criterion says only "category CRUD" — no explicit undo-lifecycle callout (unlike TEST-03 for AccountManager). The underlying code is byte-for-byte structurally identical between the two components.
   - What's unclear: Whether the planner should treat this as "not required, skip for time" or "trivially cheap to include since the pattern is proven, include for completeness."
   - Recommendation: Include all 4 cases — the marginal cost is low (it's a near-direct copy of the already-verified `AccountManager` suite) and it closes the same documented `CONCERNS.md` gap for a second component with identical fragility, which is squarely in the spirit of what this phase is trying to accomplish even though TEST-06's wording didn't call it out explicitly.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Running `npm test` | Yes | v24.18.0 [VERIFIED: `node --version`] | — |
| react-scripts / jest | Test execution | Yes | react-scripts 5.0.1, jest 27.5.1 [VERIFIED: `npx react-scripts test --version`] | — |
| @testing-library/react | Component rendering/querying | Yes | 16.3.2, confirmed compatible with installed React 19.2.7 [VERIFIED: 15 existing test suites / 109 tests pass under this combination] | — |

**Missing dependencies with no fallback:** None.
**Missing dependencies with fallback:** None — everything this phase needs is already installed and proven working via this session's scratch verification.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Jest 27.5.1, via `react-scripts test` (CRA's bundled preset; no standalone `jest.config.*`) [VERIFIED] |
| Config file | none — `resetMocks: true` is a critical hardcoded default (see Common Pitfalls, carried forward from Phase 9) |
| Quick run command | `CI=true npx react-scripts test --watchAll=false src/components/features/AccountManager.test.js` (swap filename per task) |
| Full suite command | `CI=true npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TEST-03 | `AccountManager.js` CRUD + balance adjustment + undo lifecycle (including unmount) | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/features/AccountManager.test.js` | ❌ Wave 0 — this phase creates it |
| TEST-04 | `TransactionFlyout.js` add/edit transactions | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/features/TransactionFlyout.test.js` | ❌ Wave 0 — this phase creates it |
| TEST-05 | `AddAssetFlyout.js` add/edit portfolio assets | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/features/AddAssetFlyout.test.js` | ❌ Wave 0 — this phase creates it |
| TEST-06 | `CategoryManager.js` category CRUD | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/features/CategoryManager.test.js` | ❌ Wave 0 — this phase creates it |

### Sampling Rate

- **Per task commit:** Run the single test file the task touched (`CI=true npx react-scripts test --watchAll=false <file>`)
- **Per wave merge:** `CI=true npm test` (full suite — 15 existing test suites / 109 tests, verified passing baseline this session, must remain green alongside the 4 new files)
- **Phase gate:** Full suite green before `/gsd-verify-work`, per the phase's success criteria ("every case passes")

### Wave 0 Gaps

- [ ] `src/components/features/AccountManager.test.js` — covers TEST-03 (does not exist yet)
- [ ] `src/components/features/TransactionFlyout.test.js` — covers TEST-04 (does not exist yet)
- [ ] `src/components/features/AddAssetFlyout.test.js` — covers TEST-05 (does not exist yet)
- [ ] `src/components/features/CategoryManager.test.js` — covers TEST-06 (does not exist yet)
- [ ] No shared fixtures/framework install needed — matches this codebase's existing "no shared `__fixtures__` directory" convention

## Security Domain

Not applicable — this phase adds test files only, touches zero production code paths, and introduces no new input surfaces, authentication, or data handling beyond what Phase 9 and prior phases already cover. No ASVS categories apply.

## Sources

### Primary (HIGH confidence — verified by execution in this repo)

- `src/components/features/AccountManager.js`, `TransactionFlyout.js`, `AddAssetFlyout.js`, `CategoryManager.js` — read in full; every scenario in the Function-by-Function Test Plan traces to a specific line/branch in these files
- `src/context/FinanceContext.js`, `AuthContext.js`, `ToastContext.js` — read in full to confirm hook return shapes for mocking
- `src/components/ui/select.js`, `sheet.js`, `dialog.js` — read in full to confirm no Radix usage despite installed `@radix-ui/*` packages
- Scratch test files written and executed this session via `CI=true npx react-scripts test`, then deleted (`git status` confirmed clean tree afterward): `__scratch_am_verify.test.js` (AccountManager mock/fake-timer/unmount verification, including the corrected unmount finding), `__scratch_tf_verify.test.js` (TransactionFlyout add/edit mode), `__scratch_aaf_cm_verify.test.js` (AddAssetFlyout branching + CategoryManager CRUD/undo)
- `.planning/phases/09-core-data-layer-test-coverage/09-RESEARCH.md` — Phase 9's verified `resetMocks: true` pitfall, confirmed to apply identically at this layer
- `.planning/codebase/CONCERNS.md`, `TESTING.md` — existing codebase audit documents
- `src/components/features/Vault/FamilyAccessList.test.js`, `src/components/ui/confirm-modal.test.js`, `src/lib/permissions.test.js` — read as style references for this codebase's `describe`/`test`/mocking conventions
- `package.json` — verified installed versions of `@testing-library/react`, `@testing-library/user-event`, `react`, `react-dom`

### Secondary (MEDIUM confidence)

None retained as load-bearing — every claim material to this phase's test plan was verified by execution in this repo rather than sourced externally.

### Tertiary (LOW confidence)

None.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new dependencies, all versions verified against `package.json`/installed `node_modules`
- Architecture (mock + fake-timer design): HIGH — entire mock architecture and fake-timer undo lifecycle written and executed against the real components in this repo this session
- Critical Correction (unmount behavior): HIGH — directly executed and observed twice (AccountManager + CategoryManager), with explicit console-error spying and try/catch to rule out silent throws
- Pitfalls: HIGH — all 5 pitfalls were discovered and confirmed through actual failing/passing test runs, not inferred

**Research date:** 2026-07-11
**Valid until:** 2026-08-10 (30 days — stable, no fast-moving dependencies; re-verify if `react-scripts`, `react`, or the 4 components under test change before this phase executes)
