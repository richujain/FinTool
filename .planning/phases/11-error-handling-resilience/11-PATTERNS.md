# Phase 11: Error Handling & Resilience - Pattern Map

**Mapped:** 2026-07-11
**Files analyzed:** 12 files to modify (8 components/pages, 4 test files fully rewritten) + 6 test files touched overall + 1 new component + 1 new component test + 2 net-new test files
**Analogs found:** 12 / 12 (this phase is almost entirely self-referential — the existing codebase already contains the exact target pattern in `TransactionList.js` and `AccountManager.js`; the only file with zero existing analog is `ErrorBoundary.js`, for which RESEARCH.md supplies a complete verified implementation)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `src/components/features/AccountManager.js` | component (feature, form+list) | CRUD (mutation error feedback) | itself — already has `addToast` wired for delete-undo; only 3 catch blocks need the same pattern | exact (self-analog) |
| `src/components/features/CategoryManager.js` | component (feature, form+list) | CRUD | `AccountManager.js` (byte-for-byte identical `handleDelete`/`handleAdd` structure, confirmed Phase 10) | exact |
| `src/components/features/TransactionFlyout.js` | component (feature, flyout form) | CRUD | `AccountManager.js` add-handler (post-conversion) / `TransactionList.js` (for the `useToast` import pattern, since this file doesn't import it yet) | role-match |
| `src/components/features/AddAssetFlyout.js` | component (feature, flyout form) | CRUD | same as `TransactionFlyout.js` | role-match |
| `src/components/features/UpdatePriceModal.js` | component (feature, modal form) | CRUD | same as `TransactionFlyout.js` | role-match |
| `src/pages/Settings.js` | page (route) | request-response (auth actions) | `TransactionList.js`'s toast-on-failure pattern (for copy/duration convention); needs a brand-new `useToast` import since `Settings.js` currently imports none | role-match |
| `src/components/layout/ErrorBoundary.js` | component (structural wrapper, class component) | render-error-catch (no existing analog: only class component in the app) | `src/components/layout/AuthGuard.js` / `AppLayout.js` (for file-location + "wraps routed tree" convention only, not implementation — those are functional components) | no direct implementation analog; RESEARCH.md provides full verified implementation |
| `src/App.js` | provider/route composition | wiring | itself (existing `ToastProvider`/`AnimatedRoutes` nesting) | exact (in-place edit, no analog needed) |
| `src/components/features/AccountManager.test.js` | test | component test | itself (existing `mockAddToast` setup already present) | exact |
| `src/components/features/CategoryManager.test.js` | test | component test | `AccountManager.test.js` (same mock/assert structure) | exact |
| `src/components/features/TransactionFlyout.test.js` | test | component test | `AccountManager.test.js` (for the `ToastContext` mock block to add) | role-match |
| `src/components/features/AddAssetFlyout.test.js` | test | component test | `AccountManager.test.js` (for the `ToastContext` mock block to add) | role-match |
| `src/components/features/UpdatePriceModal.test.js` (net-new) | test | component test | `AccountManager.test.js` / RESEARCH.md's toast-assertion pattern | role-match (no prior file) |
| `src/pages/Settings.test.js` (net-new) | test | component test | `AccountManager.test.js` for the mock/assert shape; no prior Settings test to inherit structure from | role-match (no prior file) |
| `src/components/layout/ErrorBoundary.test.js` (net-new) | test | component test (render-error) | none in-repo — RESEARCH.md's `Code Examples` section supplies the full verified suite (console.error spy + jsdom `window.location.reload` stub) | no analog; use RESEARCH.md example verbatim |

## Pattern Assignments

### `src/components/features/AccountManager.js` (component, CRUD) — 3 catch-block conversions

**Analog:** itself — `addToast` is already imported and used for the delete-undo toast (line 78 area), and the `handleAdd` catch already exists at lines 46-48.

**Imports** (lines 1-11, unchanged — `useToast` already imported at line 11):
```javascript
import { useToast } from '../../context/ToastContext';
```
Inside component (line 16, unchanged):
```javascript
const { addToast } = useToast();
```

**Core pattern — mechanical conversion, apply at all 3 sites in this file** (per RESEARCH.md Pattern 1, verified against actual file lines 24, 35, 46-48):
```javascript
// BEFORE (add-account catch, ~line 46-48)
} catch (err) {
  console.error("Failed to add account", err);
  setError("Failed to add account: " + err.message);
} finally {
  setLoading(false);
}

// AFTER
} catch (err) {
  console.error("Failed to add account", err);
  addToast({ message: 'Failed to add account.', duration: 4000 });
} finally {
  setLoading(false);
}
```
Also remove: `const [error, setError] = useState(null);` (line 24), the `setError(null)` reset call (line 35), and the inline `{error && (...)}` JSX block — verified no other use of `error` state exists (RESEARCH.md Pattern 2 table).

**Delete-rollback catch (implicit-silent → toast):**
```javascript
} catch (err) {
  console.error(<existing contextual message>, err);
  addToast({ message: 'Failed to delete account.', duration: 4000 });
}
```

**Balance-adjustment catch — ERR-01's exact target (fully silent → toast):**
```javascript
} catch (err) {
  console.error(<existing contextual message>, err);
  addToast({ message: 'Failed to update account balance.', duration: 4000 });
}
```

---

### `src/components/features/CategoryManager.js` (component, CRUD) — 2 catch-block conversions

**Analog:** `src/components/features/AccountManager.js` (confirmed byte-for-byte identical `handleDelete` structure, Phase 10 finding).

Apply the identical transform as `AccountManager.js`'s add-catch and delete-rollback-catch above, with copy `Failed to add category.` and `Failed to delete category.` respectively. Remove the `error` state / inline JSX block per Pattern 2 (verified: `error` used for display only, submit `disabled={loading || !newCatName.trim()}` does not reference it).

---

### `src/components/features/TransactionFlyout.js`, `AddAssetFlyout.js`, `UpdatePriceModal.js` (components, CRUD) — 1 catch-block conversion each, plus new import

**Analog:** `AccountManager.js` post-conversion state (for the catch-block shape); `TransactionList.js` (for the `useToast` import line, since none of these 3 files import it yet — confirmed via RESEARCH.md).

**New import to add** (none of these 3 files currently have it):
```javascript
import { useToast } from '../../context/ToastContext';
```
**New hook destructure inside component body, alongside existing hooks:**
```javascript
const { addToast } = useToast();
```

**Core pattern (identical shape across all 3 files):**
```javascript
// BEFORE
} catch (err) {
  console.error(<existing contextual message>, err);
  setError("Failed to X: " + err.message);
}

// AFTER
} catch (err) {
  console.error(<existing contextual message>, err);
  addToast({ message: '<copy>', duration: 4000 });
}
```
Copy per file: `TransactionFlyout.js` → `Failed to save transaction.`; `AddAssetFlyout.js` → `Failed to save asset.`; `UpdatePriceModal.js` → `Failed to update price.`

Remove `error` state and inline JSX block in all 3 (Pattern 2 — verified none of the 3 submit-button `disabled` conditions reference `error`).

---

### `src/pages/Settings.js` (page, request-response) — 4 handler conversions

**Analog:** `TransactionList.js`'s toast-on-failure convention (copy style, `duration: 4000`); this file currently has zero toast usage and zero `useToast` import (verified lines 1-16 above — no `ToastContext` import exists).

**New import to add:**
```javascript
import { useToast } from '../context/ToastContext';
```
(note: relative path is `../context/...` not `../../context/...` since `Settings.js` lives in `src/pages/`, one level shallower than `src/components/features/`)

**New hook destructure:**
```javascript
const { addToast } = useToast();
```

**Core pattern — 4 sites, verified at lines 66, 76-78, 88-91, 99-101:**
```javascript
// BEFORE (update-profile, line 76-78)
} catch (error) {
  console.error(<existing contextual message>, error);
  alert('Failed to update profile: ' + error.message);
}

// AFTER
} catch (error) {
  console.error(<existing contextual message>, error);
  addToast({ message: 'Failed to update profile.', duration: 4000 });
}
```

Site-specific copy (preserve the reauth hint on the 2 auth-sensitive sites per UI-SPEC):
| Handler | Old | New |
|---|---|---|
| `handleUpdateProfile` (line ~78) | `alert('Failed to update profile: ' + error.message)` | `addToast({ message: 'Failed to update profile.', duration: 4000 })` |
| `handleUpdatePassword` (line ~91) | `alert('Failed to update password. You may need to sign out and sign back in to perform this action.')` | `addToast({ message: 'Failed to update password. Try signing out and back in.', duration: 4000 })` |
| `handleDeleteAccount` (line ~101) | `alert('Failed to delete account. You may need to sign out and sign back in to perform this action.')` | `addToast({ message: 'Failed to delete account. Try signing out and back in.', duration: 4000 })` |
| `handleLogout` (line ~66, fully silent) | `console.error(error)` only | `addToast({ message: 'Failed to log out.', duration: 4000 })` added after `console.error` |

**Do not touch:** the paired success `alert('Password updated successfully.')` (line 88) — explicitly out of scope per CONTEXT.md.

---

### `src/components/layout/ErrorBoundary.js` (component, render-error-catch) — new file

**Analog:** none in-repo (zero existing class components — confirmed via `grep -rln "extends React.Component"` in RESEARCH.md). Use RESEARCH.md's fully verified implementation verbatim (already checked against `button.js`'s actual `size="lg"`/`variant="default"` output and UI-SPEC.md's spacing/typography tokens).

**Location:** `src/components/layout/ErrorBoundary.js` (co-located with `AuthGuard.js`/`AppLayout.js`, the other structural route-tree wrappers — confirmed existing convention).

**Full component:**
```javascript
import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { Button } from '../ui/button';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Uncaught render error', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="min-h-screen flex flex-col items-center justify-center px-4 text-center bg-white dark:bg-slate-950"
        >
          <div className="w-16 h-16 mb-4 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <AlertTriangle size={32} className="text-slate-400 dark:text-slate-500" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
            Something went sideways
          </h1>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 max-w-sm mb-8">
            This page hit a snag. Reloading usually fixes it — your data is safe.
          </p>
          <Button variant="default" size="lg" onClick={() => window.location.reload()}>
            Reload page
          </Button>
        </motion.div>
      );
    }
    return this.props.children;
  }
}
```

---

### `src/App.js` (wiring) — wrap `<AnimatedRoutes />`

**Analog:** itself — existing `ToastProvider`/`AnimatedRoutes` nesting.

**Core pattern:**
```javascript
import ErrorBoundary from './components/layout/ErrorBoundary';
// ...
<ToastProvider>
  <ErrorBoundary>
    <AnimatedRoutes />
  </ErrorBoundary>
</ToastProvider>
```
Place `ErrorBoundary` **inside** `ToastProvider`, not around it — keeps the toast stack (rendered as a sibling of `children` inside `ToastProvider`, confirmed `ToastContext.js` lines 1-30+) outside the boundary's failure domain. No change needed to `App.test.js` (confirmed passthrough-when-no-error is transparent to the existing test).

---

### Test files

#### `src/components/features/AccountManager.test.js` (rewrite 2 stale assertions)

**Analog:** itself — `mockAddToast` already declared/cleared in `beforeEach`.

Replace the 2 "current behavior, don't fix" tests with toast-asserting equivalents. Full verified before/after code is in RESEARCH.md `## Code Examples` § "Rewriting AccountManager.test.js's 2 stale 'don't fix' tests" — copy that pattern directly:
```javascript
await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
  expect.objectContaining({ message: 'Failed to add account.', duration: 4000 })
));
expect(screen.queryByText(/Failed to add account: network down/)).not.toBeInTheDocument();
```

#### `src/components/features/CategoryManager.test.js` (rewrite 1 stale assertion)

**Analog:** `AccountManager.test.js`'s rewritten pattern above — same shape, `Failed to add category.` copy.

#### `src/components/features/TransactionFlyout.test.js`, `AddAssetFlyout.test.js` (add ToastContext mock + rewrite 1 assertion each)

**Analog:** `AccountManager.test.js`'s existing `ToastContext` mock block (these 2 files currently have NONE — confirmed via RESEARCH.md, `TransactionFlyout.test.js` even has an explicit comment stating so at line 15, now stale and must be removed).

**Pattern to add (top of file, before component import or near other `jest.mock` calls):**
```javascript
const mockAddToast = jest.fn();
jest.mock('../../context/ToastContext', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}));
```
Add `mockAddToast.mockClear();` to `beforeEach`. Without this mock, both files will crash immediately on render once the corresponding component adds a real `useToast()` call (verified failure mode: `TypeError: Cannot destructure property 'addToast' of 'useToast(...)' as it is undefined`).

#### `src/components/features/UpdatePriceModal.test.js` (net-new)

**Analog:** `AccountManager.test.js` — same `ToastContext` mock block + `mockAddToast` assertion pattern, applied to a brand-new file since no test previously existed for this component.

#### `src/pages/Settings.test.js` (net-new)

**Analog:** `AccountManager.test.js` for mock/assertion shape (adapted to `'../context/ToastContext'` relative path since `Settings.js` is one level shallower than `src/components/features/*`).

#### `src/components/layout/ErrorBoundary.test.js` (net-new)

**Analog:** none in-repo — RESEARCH.md's `## Code Examples` § "ErrorBoundary.test.js — full RTL suite" is the verified, ready-to-use suite (3 tests: passthrough-when-no-error, fallback-on-throw with `console.error` spy, Reload-button click with `window.location.reload` jsdom stub). Copy verbatim; both jsdom pitfalls (RESEARCH.md Pitfall 4 and 5) are already handled in that example.

## Shared Patterns

### Toast error feedback (the phase's single dominant pattern)
**Source:** `src/context/ToastContext.js` (`addToast({ message, actionLabel, onAction, duration = 5000 })`, confirmed lines 1-30+) and `src/components/features/TransactionList.js` lines 65-69 (canonical failure-toast usage: `addToast({ message: 'Failed to delete transaction.', duration: 4000 })`)
**Apply to:** All 8 component/page files in this phase — every converted catch block follows exactly this shape: `console.error(context, err)` (unchanged) immediately followed by `addToast({ message: '<UI-SPEC copy>', duration: 4000 })`.
```javascript
} catch (err) {
  console.error(<existing contextual message>, err);
  addToast({ message: '<exact copy from 11-UI-SPEC.md>', duration: 4000 });
}
```
Never replace or alter the existing `console.error` call — only append the `addToast` call after it.

### `ToastContext` test mock (for any file gaining `useToast` for the first time)
**Source:** `src/components/features/AccountManager.test.js`'s existing mock block
**Apply to:** `TransactionFlyout.test.js`, `AddAssetFlyout.test.js`, `UpdatePriceModal.test.js` (net-new), `Settings.test.js` (net-new)
```javascript
const mockAddToast = jest.fn();
jest.mock('../../context/ToastContext', () => ({  // adjust path depth per file location
  useToast: () => ({ addToast: mockAddToast }),
}));
// in beforeEach:
mockAddToast.mockClear();
```

### Dead-state removal (inline `setError`)
**Source:** RESEARCH.md `## Architecture Patterns` § Pattern 2 (verified per-component, no exceptions)
**Apply to:** `AccountManager.js`, `AddAssetFlyout.js`, `CategoryManager.js`, `TransactionFlyout.js`, `UpdatePriceModal.js`
Remove in all 5: `const [error, setError] = useState(null);`, every `setError(null)`/`setError("Failed to X: " + err.message)` call, and the `{error && (<div className="p-3 text-sm text-red-600 ...">{error}</div>)}` JSX block. Verified none of the 5 submit-button `disabled` conditions reference `error`.

### `console.error` logging convention (unchanged, never modified)
**Source:** existing convention across the whole codebase (`.planning/codebase/CONVENTIONS.md`)
**Apply to:** all 12 conversion sites — the `console.error(contextMessage, err)` call already present in every catch block stays byte-for-byte unchanged; only what happens after it changes.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `src/components/layout/ErrorBoundary.js` | component (class) | render-error-catch | Zero existing class components in this codebase (grep-confirmed in RESEARCH.md) — no in-repo implementation analog exists. RESEARCH.md supplies a complete, pre-verified implementation instead (matches UI-SPEC.md token-for-token); use it directly rather than searching further. |

## Metadata

**Analog search scope:** `src/components/features/`, `src/pages/`, `src/context/`, `src/components/layout/`, `src/components/ui/`
**Files scanned:** `AccountManager.js`, `AccountManager.test.js`, `CategoryManager.js`, `TransactionFlyout.js`, `TransactionFlyout.test.js`, `AddAssetFlyout.js`, `AddAssetFlyout.test.js`, `UpdatePriceModal.js`, `Settings.js`, `Bills.js`, `TransactionList.js`, `ToastContext.js`, `App.js`, `App.test.js`, `AuthGuard.js`, `button.js` (all cross-referenced against RESEARCH.md's own verified reads plus direct grep/read confirmation this session)
**Pattern extraction date:** 2026-07-11
