# Phase 10: Write-Path Component Test Coverage - Pattern Map

**Mapped:** 2026-07-11
**Files analyzed:** 4 (all new test files; zero production files modified)
**Analogs found:** 4 / 4

## File Classification

| New File | Role | Data Flow | Closest Analog | Match Quality |
|----------|------|-----------|-----------------|---------------|
| `src/components/features/AccountManager.test.js` | test (component) | CRUD + event-driven (optimistic-UI/timer) | `src/components/features/Vault/FamilyAccessList.test.js` | role-match (best available; only existing component test with delete-confirmation + context-hook-mock structure) |
| `src/components/features/TransactionFlyout.test.js` | test (component) | CRUD (request-response, form submit) | `src/components/features/Vault/FamilyAccessList.test.js` | role-match (form/toggle/submit structure analogous; no closer flyout-style test exists) |
| `src/components/features/AddAssetFlyout.test.js` | test (component) | CRUD (multi-call sequencing) | `src/components/features/Vault/FamilyAccessList.test.js` | role-match (closest available; multi-call sequencing is unique to this file, verified directly against `AddAssetFlyout.js` per RESEARCH.md) |
| `src/components/features/CategoryManager.test.js` | test (component) | CRUD + event-driven (optimistic-UI/timer, structurally identical to AccountManager) | `src/components/features/AccountManager.test.js` (sibling, this phase) | exact (same `handleDelete` pattern, confirmed byte-for-byte structurally identical in RESEARCH.md) |

**Note:** No prior test file in this codebase mocks `../../lib/db` or uses `jest.useFakeTimers()` for an undo/timer lifecycle — `FamilyAccessList.test.js` is the closest *structural/stylistic* analog (context-hook mocking, `describe`/`test` nesting, delete-confirmation flow, `waitFor` assertions on mocked async functions) but does NOT itself demonstrate automocking a data module or fake timers. Those two techniques are documented and execution-verified directly in `10-RESEARCH.md` (`## Pattern 1`, `## Pattern 2`) and should be treated as the primary source for those specific mechanics, with `FamilyAccessList.test.js` supplying the surrounding file structure/style.

## Pattern Assignments

### `src/components/features/AccountManager.test.js` (test, CRUD + event-driven)

**Style analog:** `src/components/features/Vault/FamilyAccessList.test.js`
**Mechanics source (execution-verified):** `10-RESEARCH.md` §"Pattern 1", §"Pattern 2", §"Critical Correction to CONTEXT.md"

**Imports + context-hook mocking pattern** (analog lines 1-17, adapted per RESEARCH.md's verified example):
```javascript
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
```
Note the import depth difference from the analog: `FamilyAccessList.test.js` lives in `Vault/` (one level deeper) and uses `../../../context/...`; `AccountManager.test.js` lives directly in `src/components/features/` and must use `../../context/...` and `../../lib/db` (two levels up, not three).

**`beforeEach` mock reinstallation pattern** (analog lines 42-44, extended per Phase 9's `resetMocks: true` finding, carried forward identically):
```javascript
beforeEach(() => {
  mockAddToast.mockClear();
  db.addAccount.mockResolvedValue(undefined);
  db.deleteAccount.mockResolvedValue(undefined);
  db.adjustAccountBalance.mockResolvedValue(undefined);
});
```

**Setup helper pattern** (analog lines 27-40, `renderList()`):
```javascript
function setup(accounts = [baseAccount]) {
  mockUseFinance.mockReturnValue({ accounts });
  mockUseAuth.mockReturnValue({ currentUser: { uid: 'u1' } });
  const utils = render(<AccountManager />);
  fireEvent.click(screen.getByText('Manage Accounts')); // opens the Sheet
  return utils;
}
```

**Delete-confirmation / async-assertion pattern** (analog lines 261-274, `waitFor` on mocked async fn + toast assertion — same shape for the optimistic-delete flow):
```javascript
await waitFor(() => expect(removeDependent).toHaveBeenCalledWith('dependent@example.com'));
await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith({
  message: 'Family member removed.',
  duration: 3000,
}));
```
Adapt directly for `AccountManager`'s `addToast({ message: 'Account deleted.', actionLabel: 'UNDO', duration: 5000, onAction })`.

**Fake-timer undo-lifecycle pattern (RESEARCH.md, execution-verified, no in-repo analog exists)**:
```javascript
describe('undo-delete lifecycle with fake timers', () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  test('optimistic hide -> undo cancels timer -> deleteAccount never called', () => {
    setup();
    const trashBtn = document.querySelector('.hover\\:text-red-500');
    fireEvent.click(trashBtn);

    expect(screen.queryByText('Primary Checking')).not.toBeInTheDocument();
    expect(mockAddToast).toHaveBeenCalledTimes(1);
    const { onAction } = mockAddToast.mock.calls[0][0];

    act(() => { onAction(); });
    expect(screen.getByText('Primary Checking')).toBeInTheDocument();

    act(() => { jest.advanceTimersByTime(5000); });
    expect(db.deleteAccount).not.toHaveBeenCalled();
  });

  test('optimistic hide -> timer fires without undo -> deleteAccount called', async () => {
    setup();
    fireEvent.click(document.querySelector('.hover\\:text-red-500'));

    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(db.deleteAccount).toHaveBeenCalledWith('acct-1');
  });

  // CORRECTED per RESEARCH.md's "Critical Correction to CONTEXT.md" —
  // unmount does NOT cancel the pending setTimeout; delete STILL proceeds.
  test('unmounting before the timer fires does not throw, but the delete still proceeds', async () => {
    const { unmount } = setup();
    fireEvent.click(document.querySelector('.hover\\:text-red-500'));

    expect(() => unmount()).not.toThrow();

    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(db.deleteAccount).toHaveBeenCalledWith('acct-1'); // NOT .not.toHaveBeenCalled()
  });
});
```

**Trash-button selector pitfall (RESEARCH.md Pitfall 4):** no accessible name exists on the delete icon button — must use `document.querySelector('.hover\\:text-red-500')` (escaped colon), not `getByRole('button', { name: ... })`.

**Fixture-naming pitfall (RESEARCH.md Pitfall 2):** never use an account name that collides with static UI text — e.g. avoid bare `"Checking"` (collides with the account-type `<Select>`'s default rendered value); use `"Primary Checking"` instead.

**Error-handling (test current behavior as-is, do not fix; per CONTEXT.md decision):**
- Add-account failure → inline error div `"Failed to add account: " + err.message` (not a toast).
- Balance-adjustment failure → silent: `editingId` resets to `null`, no user-facing error UI at all (documented gap for Phase 11).

---

### `src/components/features/TransactionFlyout.test.js` (test, CRUD/request-response)

**Style analog:** `src/components/features/Vault/FamilyAccessList.test.js` (context-hook mocking + `describe`/`test` structure)
**Mechanics source (execution-verified):** `10-RESEARCH.md` §"Pattern 3", §"Code Examples"

**Add-mode pattern** (RESEARCH.md, verified):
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
    accountId: 'acct-1', categoryId: 'cat-exp-1', date: '2026-01-15',
  }));
});
```

**Edit-mode pattern** (RESEARCH.md, verified — controlled `open`/`onOpenChange` props, skip trigger-button click):
```javascript
test('edit-mode: initialTx pre-fills fields and submit calls updateTransaction not addTransaction', async () => {
  const initialTx = { id: 'tx-1', amount: 10, type: 'expense', categoryId: 'cat-exp-1',
    accountId: 'acct-1', date: '2026-01-01', description: 'old', receiptUrl: '' };
  render(<TransactionFlyout initialTx={initialTx} open={true} onOpenChange={() => {}} />);

  expect(screen.getByLabelText('Amount')).toHaveValue(10);
  fireEvent.click(screen.getByText('Update Transaction'));

  await waitFor(() => expect(db.updateTransaction).toHaveBeenCalledTimes(1));
  expect(db.addTransaction).not.toHaveBeenCalled();
});
```

**Form-field-by-label pattern (RESEARCH.md Pattern 3):** `<Label htmlFor>` + `<Input id>` pairs across all 4 components resolve reliably via `screen.getByLabelText(...)`.

**Custom `<Select>` interaction (RESEARCH.md Pattern 4):** hand-rolled, not Radix — `fireEvent.click` trigger button, then `fireEvent.click` the target `SelectItem` text; no `waitFor`/portal handling needed.

**Error-handling (as-is):** `addTransaction` rejects → inline error div `"Failed to add transaction: " + err.message`.

---

### `src/components/features/AddAssetFlyout.test.js` (test, CRUD/multi-call sequencing)

**Style analog:** `src/components/features/Vault/FamilyAccessList.test.js`
**Mechanics source (execution-verified):** `10-RESEARCH.md` §"Code Examples" → "AddAssetFlyout: full add-mode branching verification"

```javascript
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

**Ticker-uppercasing, dedup-guard, and edit-mode call-sequence details:** see RESEARCH.md's Function-by-Function Test Plan (§AddAssetFlyout) — these are line-referenced to `AddAssetFlyout.js` (lines 54-68, 86, 108-116, 124, 131-144) and should be copied directly into individual test cases, one scenario per row of that table.

**Error-handling (as-is):** any `db.js` call rejects → inline error div `"Failed to save asset: " + err.message`.

---

### `src/components/features/CategoryManager.test.js` (test, CRUD + event-driven, exact analog to AccountManager)

**Analog:** `src/components/features/AccountManager.test.js` (sibling file, written earlier in this same phase) — `CategoryManager.js`'s `handleDelete` (lines 48-84) is structurally identical to `AccountManager.js`'s, confirmed in RESEARCH.md by reading both files side-by-side and empirically re-verifying the same unmount-still-deletes outcome for `deleteCategory`.

**Reuse directly:** the entire fake-timer undo-lifecycle `describe` block from `AccountManager.test.js` (all 3 cases: undo-cancels, timer-fires, unmount-still-deletes), swapping `deleteAccount`→`deleteCategory`, `accounts`→`categories`, and the fixture id.

**Add-category pattern** (RESEARCH.md, verified, default color/icon assertion):
```javascript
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

**Error-handling (as-is):** `addCategory` rejects → inline error div `"Failed to add category: " + err.message`.

**Coverage-depth note (per RESEARCH.md Open Questions):** include the full 4-case undo lifecycle (not just a lighter 2-case version) — marginal cost is low since it is a near-direct copy of `AccountManager.test.js`'s already-written suite, and it closes the same `CONCERNS.md`-documented fragility for a second component.

---

## Shared Patterns

### Context-hook mocking (all 4 files)
**Source:** `src/components/features/Vault/FamilyAccessList.test.js` lines 1-17
**Apply to:** All 4 new test files — mock `useFinance` (FinanceContext), `useAuth` (AuthContext), and (AccountManager + CategoryManager only) `useToast` (ToastContext). TransactionFlyout/AddAssetFlyout do not consume `useToast`.
```javascript
const mockUseFinance = jest.fn();
jest.mock('../../context/FinanceContext', () => ({ useFinance: () => mockUseFinance() }));
const mockUseAuth = jest.fn();
jest.mock('../../context/AuthContext', () => ({ useAuth: () => mockUseAuth() }));
```

### Automocking `../../lib/db` + `beforeEach` reinstallation (all 4 files)
**Source:** `10-RESEARCH.md` §"Pattern 1" (execution-verified); no in-repo precedent — this is a new pattern for this phase, one layer above Phase 9's `firebase/firestore` factory mock.
**Apply to:** All 4 new test files.
```javascript
jest.mock('../../lib/db');
const db = require('../../lib/db');

beforeEach(() => {
  db.<fnUsedByThisComponent>.mockResolvedValue(<value>);
  // repeat per function; MUST be inside beforeEach — resetMocks:true (CRA default)
  // wipes implementations before every test (identical to Phase 9's verified finding)
});
```

### `resetMocks: true` pitfall (all 4 files, carried forward from Phase 9)
**Source:** `.planning/phases/09-core-data-layer-test-coverage/09-RESEARCH.md`, re-verified in `10-RESEARCH.md` §"Common Pitfalls" Pitfall 1
**Apply to:** Every mock implementation in all 4 files — never set `.mockResolvedValue`/`.mockRejectedValue` at module scope or expect it to persist across tests; always reinstall inside `beforeEach`.

### Fake-timer undo/delete lifecycle (AccountManager + CategoryManager only)
**Source:** `10-RESEARCH.md` §"Pattern 2", §"Critical Correction to CONTEXT.md" (execution-verified, no in-repo precedent)
**Apply to:** `AccountManager.test.js`, `CategoryManager.test.js`
- Scope `jest.useFakeTimers()`/`jest.useRealTimers()` to a nested `describe` with its own `beforeEach`/`afterEach`.
- Capture the `onAction` callback from `mockAddToast.mock.calls[0][0].onAction` to simulate "clicking Undo" (no real `ToastProvider` is rendered).
- **CRITICAL:** the unmount-before-timer-fires case must assert `deleteAccount`/`deleteCategory` **WAS** called (not "not called") — see Critical Correction below.
- Advancing timers past an internal `await` requires `await act(async () => { jest.advanceTimersByTime(5000); await Promise.resolve(); await Promise.resolve(); })` — two flushed microtask ticks (RESEARCH.md Pitfall 5).

### Escaped-class selector for icon-only buttons (AccountManager + CategoryManager)
**Source:** `10-RESEARCH.md` §"Common Pitfalls" Pitfall 4
**Apply to:** Any test clicking the delete/trash icon button (no `aria-label` exists).
```javascript
document.querySelector('.hover\\:text-red-500')
```

### `waitFor` + mocked async fn assertion shape (all 4 files)
**Source:** `src/components/features/Vault/FamilyAccessList.test.js` lines 261-274, 291-304
**Apply to:** Every submit/save/delete test asserting a `db.js` call happened.
```javascript
await waitFor(() => expect(mockedFn).toHaveBeenCalledWith(expect.objectContaining({ ... })));
```

## Critical Correction to Apply (do not deviate)

CONTEXT.md's original wording for the AccountManager unmount test case ("does not call `deleteAccount` after unmount") is **factually wrong** and must NOT be implemented as written. `10-RESEARCH.md`'s "Critical Correction to CONTEXT.md" section (execution-verified twice, for both `AccountManager`/`deleteAccount` and `CategoryManager`/`deleteCategory`) established the true current behavior: unmounting does not cancel the bare `setTimeout` (no cleanup path exists in the component), so the delete **still proceeds** after unmount. The planner must write this test case asserting `expect(db.deleteAccount).toHaveBeenCalledWith(...)`, not `.not.toHaveBeenCalled()`. This is a test-assertion-direction correction only — no production code changes are implied.

## No Analog Found

None — every file has at least a strong stylistic analog (`FamilyAccessList.test.js`) plus fully execution-verified mechanics documented directly in `10-RESEARCH.md` for the parts with no in-repo precedent (automocking `db.js`, fake-timer undo lifecycle).

## Metadata

**Analog search scope:** `src/components/features/` (all 4 target components + existing sibling test), `src/components/ui/confirm-modal.test.js`, `src/lib/permissions.test.js` (style references per RESEARCH.md, not separately excerpted here since `FamilyAccessList.test.js` is the more complete structural match)
**Files scanned:** `AccountManager.js`, `TransactionFlyout.js`, `AddAssetFlyout.js`, `CategoryManager.js`, `Vault/FamilyAccessList.test.js`, `context/FinanceContext.js`, `context/AuthContext.js`, `context/ToastContext.js`, `ui/select.js` (all read/verified by the researcher in `10-RESEARCH.md`)
**Pattern extraction date:** 2026-07-11
