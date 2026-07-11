# Phase 11: Error Handling & Resilience - Research

**Researched:** 2026-07-11
**Domain:** React 19 error-handling standardization (toast-based mutation feedback) + a class-component `ErrorBoundary` for a Create React App / Jest / React Testing Library codebase
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**ERR-02 scope: full literal standardization on toast (user-confirmed)**

A full audit of every `catch` block in `src/components/features/*.js` and `src/pages/*.js` (20 total) found 4 distinct patterns, not just "toast vs. silent". Claude's initial `--auto` recommendation was to leave the inline-form pattern alone (arguing it's contextual, not silent) — **the user explicitly overrode this and chose full standardization.** All 4 patterns below convert to toast:

1. **Inline `setError` state** (AccountManager add, AddAssetFlyout save, CategoryManager add, TransactionFlyout add, UpdatePriceModal update — 5 instances, byte-for-byte identical pattern: `setError("Failed to X: " + err.message)`, rendered inline in the open modal/flyout). **[user-confirmed] Decision: convert to `addToast`.** The user chose full literal consistency over Claude's contextual-UX argument — every mutation error across the app now uses the same toast mechanism, no exceptions. The `setError` state/inline-render markup can be removed if no longer used elsewhere in the same component (check per-component whether `error` state is used for anything besides display, e.g. disabling the submit button — if so, keep the state for that purpose but drive the visible message through toast instead).
2. **Toast via `addToast`** (`TransactionList.js` delete, and `Bills.js`'s 3 handlers via a local `showToast` wrapper that's just `addToast({message})` with an unused `type` param). **Decision: no change needed** — already toast-based and consistent.
3. **Native `alert()`** (`Settings.js` — update-profile, update-password, delete-account failures, 3 instances; one of these, `alert('Password updated successfully.')`, is actually a *success* message, out of scope since ERR-02 is about error feedback). **Decision: convert all 3 error-path `alert()` calls to `addToast`.** Native browser alerts are jarring and inconsistent with the rest of this app's polished, animated UI.
4. **Fully silent** (`AccountManager.js`'s `adjustAccountBalance` catch — ERR-01's explicit target; `AccountManager.js`/`CategoryManager.js`'s delete-rollback catches, which have an *implicit* signal via the item reappearing in the list but no explicit message; `Settings.js`'s logout failure). **Decision: add `addToast` error messages to all of these.** This is the actual "no user-facing feedback" gap ERR-01/ERR-02 exist to close.

**Net effect: all 20 audited catch blocks across `src/components/features` and `src/pages` end up using the same `addToast` mechanism for error feedback — genuinely zero exceptions, per the user's explicit choice.**

**ERR-01 is a specific instance of the ERR-02 pattern (confirmed)**
- `AccountManager.js`'s `adjustAccountBalance` catch is exactly ERR-01's target. Fixing it as part of the broader ERR-02 sweep (rather than a separate one-off patch) avoids touching `AccountManager.js` twice.

**ERR-03: one global error boundary, not per-route**
- A single `ErrorBoundary` component wraps the routed page content (around `<AnimatedRoutes />` / the `<Routes>` tree in `App.js`), not one boundary per individual page/route.
- **Fallback UI: simple message + a "Reload" button** (`window.location.reload()`). No retry-without-reload logic.
- **No route-based auto-recovery** (resetting the boundary via a `key` tied to `location.pathname`) — deferred, out of scope.

### Claude's Discretion
- Exact toast message copy for the newly-toasted error paths — **resolved by 11-UI-SPEC.md's per-path copy table**, reproduced below in `## Code Examples`.
- `Bills.js`'s unused `type` param on its local `showToast` wrapper — cosmetic, not touched this phase.

### Deferred Ideas (OUT OF SCOPE)
- Route-based auto-recovery for the error boundary (reset on navigation).
- `Bills.js`'s unused `type` param on `showToast`.
- The AccountManager/CategoryManager undo-timer-fires-after-unmount bug (delete proceeds even after navigating away within the undo window) — a real bug, but a different, larger change than this phase's error-*feedback* scope.

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ERR-01 | Failed `adjustAccountBalance` call in `AccountManager.js` shows a toast instead of only `console.error` | `## Code Examples` § AccountManager balance-adjustment catch; `## Common Pitfalls` § existing test that currently asserts the silent behavior and must be rewritten |
| ERR-02 | Mutation error feedback standardized on `ToastContext`'s `addToast` across `src/components/features` and `src/pages` — no mixed toast/inline/silent-console for the same class of failure | `## All 20 Catch-Block Conversion Sites` (full site-by-site table with exact copy, file:line, and before/after code); `## Common Pitfalls` § the 4 existing test files whose "current behavior, don't fix" assertions from Phase 10 will now fail and must be updated |
| ERR-03 | A React error boundary wraps page-level routes; uncaught render errors show a recoverable state instead of a blank screen | `## Architecture Patterns` § ErrorBoundary class component pattern (React 19-compatible); `## Code Examples` § full component + RTL test pattern including the `window.location.reload` and `console.error`-spy pitfalls |

</phase_requirements>

## Summary

This phase makes real, scoped production-code changes across 8 files (5 components with inline `setError`, `TransactionFlyout.js`, `AddAssetFlyout.js`, `UpdatePriceModal.js`, `AccountManager.js`, `CategoryManager.js`, `Settings.js`) plus one brand-new file (`ErrorBoundary`), wired into `App.js`. Every change is mechanical and low-risk in isolation — the `addToast({ message, duration: 4000 })` primitive already exists and is already proven working in `TransactionList.js`; the ErrorBoundary is a single, isolated class component with no interaction with the rest of the app's (entirely functional-component) codebase.

**The one non-obvious, high-value finding this research surfaced:** Phase 10 wrote 4 test files (`AccountManager.test.js`, `CategoryManager.test.js`, `AddAssetFlyout.test.js`, `TransactionFlyout.test.js`) that **each contain an explicit test asserting the CURRENT pre-Phase-11 behavior** — e.g. `"add account — failure path (current behavior, don't fix): shows inline error, not a toast"` and `"balance adjustment — silent failure (documented gap, do NOT fix): editingId still resets, no error UI"`. These tests were written *by design* to document the gap Phase 11 exists to close. **All 4 of these tests will fail the moment this phase's production-code changes land**, and must be rewritten (not just "updated") to assert the new toast-based behavior. This is not a regression to fix — it is Phase 10's tests correctly detecting the intended behavior change. The planner must budget explicit tasks for rewriting these 4 assertions, in addition to writing net-new tests for the previously-silent paths (delete-rollback catches, balance-adjustment catch, `Settings.js`, and the new `ErrorBoundary`).

A second load-bearing finding: `TransactionFlyout.test.js` and `AddAssetFlyout.test.js` **do not currently mock `ToastContext`** (the test file for `TransactionFlyout.test.js` even has a code comment confirming this: `"This component never imports useToast, so ToastContext is intentionally not mocked."`). Once this phase adds `useToast()` calls to those two components, their existing test files will crash with `Cannot destructure property 'addToast' of 'useToast(...)' as it is undefined` unless a `jest.mock('../../context/ToastContext', ...)` block (identical to `AccountManager.test.js`'s) is added to both files as part of this phase's test-file changes.

A third finding, definitively resolving the "does the `error` state serve any other purpose" question the orchestrator asked to have researched: **in all 5 components with inline `setError`, the `error` state is used for exactly one thing — rendering the inline red error box.** None of the 5 components' submit-button `disabled` conditions reference `error` (each button's `disabled` prop only checks `loading` and field-presence). This means **the `error` state, its `setError(null)`/`setError("...")` calls, and the inline `{error && (...)}` JSX block can be removed entirely in all 5 components** — there is no case requiring the state to be kept for a secondary purpose.

**Primary recommendation:** Convert all 20 sites mechanically per the site-by-site table below, using `addToast({ message: '<exact copy from 11-UI-SPEC.md>', duration: 4000 })` immediately after each `console.error(...)` call (never replacing it). Add the new `ErrorBoundary` class component at `src/components/layout/ErrorBoundary.js`, wrap `<AnimatedRoutes />` with it inside `ToastProvider` in `App.js`. Update the 4 Phase-10 test files' "don't fix" assertions to their new toast-asserting equivalents, add `ToastContext` mocks to the 2 files missing them, and add net-new test coverage for every previously-silent/inline path plus the new `ErrorBoundary`.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Mutation error feedback (toast triggering) | Browser / Client (React component tier) | — | All 20 catch blocks live inside client-side React components/pages; `addToast` is a client-side context call, no server tier exists in this app (Firestore is the only backend) |
| Toast rendering / auto-dismiss / stacking | Browser / Client (`ToastContext`/`ToastProvider`) | — | Unchanged this phase — `ToastContext.js` itself is not modified, only consumed more widely |
| Uncaught render-error recovery (`ErrorBoundary`) | Browser / Client (React component tree, above the routed pages) | — | Error boundaries are a pure React rendering-tree mechanism; there is no server-rendering tier in this CRA app for the boundary to also need to exist at |
| `console.error` logging (unchanged convention) | Browser / Client (dev console only) | — | No dedicated logging/observability service exists in this codebase (`CONVENTIONS.md` confirms `console.error`-only); this phase does not introduce one |

## Standard Stack

### Core

No new dependencies. Every capability this phase needs is already installed and in active use:

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react | 19.2.7 [VERIFIED: `package.json`] | Class-component `ErrorBoundary` (`getDerivedStateFromError`/`componentDidCatch` — no functional-component/hook equivalent exists in React 19) | Error boundaries remain class-component-only in React 19; this is unchanged from all prior React versions [CITED: react.dev / legacy.reactjs.org error boundary docs] |
| framer-motion | ^12.0.0 [VERIFIED: `package.json`] | `motion.div` entrance animation on the `ErrorBoundary` fallback (matches `PageWrapper`'s existing transition) | Already the sole animation library in this app |
| lucide-react | ^0.400.0 [VERIFIED: `package.json`] | `AlertTriangle` icon for the fallback | Already the sole icon source across the app |
| jest | 27.5.1 (bundled via `react-scripts@5.0.1`) [VERIFIED: carried forward from Phase 9/10 research, unchanged] | Test runner for the 4 updated test files + 2 new test files (`ErrorBoundary.test.js`, `Settings.test.js` if net-new) | Already the only test runner |
| @testing-library/react | 16.3.2 [VERIFIED: `package.json`] | `render`, `screen`, `fireEvent`, `waitFor` for all new/updated tests, and for simulating a thrown-during-render child in the ErrorBoundary test | Already installed and in active use |

### Supporting

None needed.

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Hand-rolled class-component `ErrorBoundary` | `react-error-boundary` (npm package) | Not installed in this repo, and CONTEXT.md's own reasoning ("this needs to be the one class component in the app") signals the user wants a minimal, dependency-free implementation matching this app's "no new infra" pattern for this phase. Introducing a new dependency for ~25 lines of boilerplate that itself still requires the same class-component internals under the hood would be inconsistent with this codebase's minimal-dependency convention (confirmed: `CONVENTIONS.md` shows no error-reporting SDK, no state-management library beyond Context — this app deliberately stays light) |

**Installation:** None required — no new packages.

## Package Legitimacy Audit

**Not applicable.** This phase adds zero new npm packages. The one new file (`ErrorBoundary.js`) is hand-written using only already-installed `react`, `framer-motion`, and `lucide-react`.

## Architecture Patterns

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│  User interacts with a form/action in a features component or page   │
│  (AccountManager / CategoryManager / TransactionFlyout /              │
│   AddAssetFlyout / UpdatePriceModal / Settings / Bills)               │
└───────────────────────────┬────────────────────────────────────────┘
                             ▼
                  async handler calls db.js fn
                  (addAccount / adjustAccountBalance / etc.)
                             │
              ┌──────────────┴──────────────┐
              ▼ resolves                     ▼ rejects
   UI updates optimistically/         catch (err) {
   normally, Sheet/Dialog closes        console.error(ctx, err);   ◄─ UNCHANGED,
                                         addToast({                    always first
                                           message: '<UI-SPEC copy>',
                                           duration: 4000
                                         });                        ◄─ NEW this phase
                                       }
                                             │
                                             ▼
                              ToastContext's ToastProvider
                              (fixed bottom-of-viewport stack,
                               unchanged this phase — renders
                               whatever addToast({message}) was
                               passed, auto-dismisses after
                               `duration`)

──────────────────────────────────────────────────────────────────────

  Separate, unrelated concern — render-time crash recovery:

  App.js
    └─ ToastProvider
         └─ ErrorBoundary   ◄─ NEW: class component, getDerivedStateFromError
              └─ AnimatedRoutes (all <Route> elements, AuthGuard, AppLayout,
                                  Dashboard/Portfolio/Reports/Bills/Vault/Settings)
                   │
                   ▼ any descendant throws during render
              ErrorBoundary.componentDidCatch(error, info) → console.error(...)
              ErrorBoundary renders fallback screen instead of children
              (full-viewport "Something went sideways" + Reload page button)
              Toast stack (rendered by ToastProvider, a SIBLING of ErrorBoundary's
              children in the tree, NOT inside it) remains mounted and unaffected —
              this is why ErrorBoundary is placed INSIDE ToastProvider, not around it
```

### Recommended Project Structure

```
src/
├── App.js                                   # MODIFIED — wrap <AnimatedRoutes /> in <ErrorBoundary>
├── components/
│   ├── layout/
│   │   ├── ErrorBoundary.js                 # NEW — class component, fallback UI
│   │   ├── ErrorBoundary.test.js            # NEW — RTL error-boundary test
│   │   ├── AuthGuard.js                     # unchanged — sibling structural wrapper (convention reference)
│   │   └── AppLayout.js                     # unchanged — sibling structural wrapper (convention reference)
│   └── features/
│       ├── AccountManager.js                # MODIFIED — 3 catch blocks (add/delete-rollback/adjustBalance)
│       ├── AccountManager.test.js           # MODIFIED — rewrite 2 "don't fix" assertions, add new toast assertions
│       ├── CategoryManager.js               # MODIFIED — 2 catch blocks (add/delete-rollback)
│       ├── CategoryManager.test.js          # MODIFIED — rewrite 1 "don't fix" assertion, add new toast assertions
│       ├── TransactionFlyout.js             # MODIFIED — add useToast import + 1 catch block
│       ├── TransactionFlyout.test.js        # MODIFIED — add ToastContext mock, rewrite 1 assertion
│       ├── AddAssetFlyout.js                # MODIFIED — add useToast import + 1 catch block
│       ├── AddAssetFlyout.test.js           # MODIFIED — add ToastContext mock, rewrite 1 assertion
│       └── UpdatePriceModal.js              # MODIFIED — add useToast import + 1 catch block (no existing test file)
└── pages/
    ├── Settings.js                          # MODIFIED — 4 handlers (logout/updateProfile/updatePassword/deleteAccount)
    └── Bills.js                             # UNCHANGED — already toast-based, confirmed no action needed
```

### Pattern 1: Toast-conversion — the mechanical transform applied at all 12 non-`Settings.js` sites

**What:** Replace `setError("Failed to X: " + err.message)` (or a fully silent catch) with `addToast({ message: '<exact copy>', duration: 4000 })`, placed immediately after the existing `console.error(...)` call. Never touch the `console.error` call itself — its contextual message and the raw `err`/`e` object stay exactly as-is, per this codebase's established convention (`CONVENTIONS.md`: "Log only in `catch` blocks, always with a contextual message before the error object").

**When to use:** Every one of the 12 sites in components with inline `setError` or silent catches (see full table below).

**Example — `AccountManager.js`'s add-account catch (before → after):**
```javascript
// BEFORE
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
`AccountManager.js` already imports and destructures `useToast`/`addToast` at the top (used for the delete-undo toast) — no new import needed for this specific site. `CategoryManager.js` is identical in this respect.

**`TransactionFlyout.js`, `AddAssetFlyout.js`, `UpdatePriceModal.js` need a new import** — none of the three currently import `useToast`:
```javascript
// Add to imports:
import { useToast } from '../../context/ToastContext';

// Add inside the component function, alongside the other hook destructures:
const { addToast } = useToast();
```

### Pattern 2: Removing the now-dead `setError` state (all 5 inline-`setError` components)

**What:** Since `error` state is used for nothing except the inline red error box in all 5 components (verified — see Summary), remove:
1. `const [error, setError] = useState(null);`
2. Every `setError(null)` call (at the top of the try block) and every `setError("Failed to X: " + err.message)` call (now replaced by `addToast(...)`, see Pattern 1)
3. The JSX block: `{error && (<div className="p-3 text-sm text-red-600 ...">{error}</div>)}`

**Verified per-component (no exceptions found):**

| Component | `error` state used for anything besides display? | Submit button `disabled` condition (verified does NOT reference `error`) |
|---|---|---|
| `AccountManager.js` | No | `disabled={loading \|\| !newName.trim() \|\| !newBalance}` |
| `AddAssetFlyout.js` | No | `disabled={loading \|\| !name}` |
| `CategoryManager.js` | No | `disabled={loading \|\| !newCatName.trim()}` |
| `TransactionFlyout.js` | No | `disabled={loading \|\| !amount \|\| !accountId}` |
| `UpdatePriceModal.js` | No | `disabled={loading \|\| !currentValue}` |

**Confidence: HIGH — [VERIFIED: read all 5 component files in full this session].** This directly and conclusively answers the orchestrator's research question: no component needs to retain `error` state for a secondary purpose. Full removal is correct in all 5 cases.

### Pattern 3: `ErrorBoundary` class component (the one class component in this codebase)

**What:** A class component using `static getDerivedStateFromError()` (sets fallback-render state) + `componentDidCatch(error, errorInfo)` (logs via `console.error`, matching this codebase's universal "log first, then safe fallback" convention). No functional-component/hook equivalent exists in React — this remains true in React 19; the only way to catch render errors in descendants is a class component implementing one or both of these lifecycle methods [CITED: react.dev error boundary docs, corroborated via WebSearch this session — "A class component becomes an error boundary if it defines either (or both) of the lifecycle methods `static getDerivedStateFromError()` or `componentDidCatch()`"].

**When to use:** Exactly once, wrapping `<AnimatedRoutes />` in `App.js`.

**Placement — inside `ToastProvider`, not outside it:**
```javascript
// App.js — MODIFIED
function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
        <AppProvider>
          <ToastProvider>
            <ErrorBoundary>
              <AnimatedRoutes />
            </ErrorBoundary>
          </ToastProvider>
        </AppProvider>
      </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
```
**Why inside `ToastProvider` and not around it:** `ToastProvider` renders the fixed-position toast stack as a sibling of its `children` (see `ToastContext.js` line 44-70 — the `<div className="fixed bottom-24 ...">` toast stack is a sibling of `{children}`, both direct children of `ToastContext.Provider`). If `ErrorBoundary` wrapped `ToastProvider` instead, a crash inside the routed pages would be caught correctly either way, but placing `ErrorBoundary` as `ToastProvider`'s child (not parent) keeps the toast-rendering machinery itself outside the boundary's failure domain, and matches CONTEXT.md's Integration Points note that the boundary wraps specifically `<AnimatedRoutes />`.

**Full component (`src/components/layout/ErrorBoundary.js`):**
```javascript
// Source: hand-written per React's documented error-boundary contract
// (react.dev), matching 11-UI-SPEC.md's full visual spec verbatim.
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
    // Matches this codebase's universal convention: log first, then safe fallback.
    // No error-reporting/telemetry service exists in this app — nothing further to wire up.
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
Tailwind spacing verification against 11-UI-SPEC.md's declared tokens: `mb-4` = 16px = `md` (icon-to-heading gap) ✓, `mb-2` = 8px = `sm` (heading-to-body gap) ✓, `mb-8` = 32px = `xl` (body-to-button gap) ✓. `Button` `variant="default" size="lg"` produces `h-12 rounded-full px-8 text-base font-semibold` per `src/components/ui/button.js` [VERIFIED: read `button.js` in full this session — `baseStyles` includes `font-semibold` universally, `size="lg"` only overrides height/padding/text-size, confirming 11-UI-SPEC.md's typography claim].

**No `AnimatePresence`/exit animation needed** (per UI-SPEC — there's no controlled unmount path for this fallback other than a full page reload, which destroys the whole React tree anyway).

### Anti-Patterns to Avoid
- **Adding a hook-based "error boundary" via `useErrorBoundary`/`react-error-boundary`'s `useErrorHandler`:** These only catch errors in **event handlers/effects**, not render-time errors thrown synchronously during a component's render — they do not replace a real error boundary for ERR-03's actual failure mode ("a single component's render crash"). This codebase's mutation-handler errors (the ERR-01/ERR-02 scope) are ALREADY caught correctly via plain `try/catch` in async handlers — that's a completely separate mechanism from what `ErrorBoundary` is for. Don't conflate the two; ERR-03 is specifically about uncaught **render** errors.
- **Wrapping each `<Route>` individually in its own `ErrorBoundary`:** Explicitly rejected by CONTEXT.md — one boundary around the whole `<AnimatedRoutes />` tree, not per-route.
- **Resetting the boundary's state via a `key={location.pathname}` trick so navigation self-heals:** Explicitly deferred by CONTEXT.md — the only recovery path this phase implements is the manual "Reload page" button (`window.location.reload()`).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Toast UI/stacking/auto-dismiss | A second toast mechanism, an "error variant" toast, or a red-colored error toast | The existing `addToast({ message, duration })` from `ToastContext.js`, exactly as `TransactionList.js` already uses it | 11-UI-SPEC.md explicitly confirms "No new toast variants... every message, success or failure, renders through the same single visual treatment" — this is a deliberate existing-pattern preservation, not a gap to fill |
| Render-error recovery for functional components | A `useErrorBoundary()` hook or third-party wrapper | A single hand-rolled class component (Pattern 3 above) | No hook equivalent exists in React (verified this session); CONTEXT.md explicitly wants exactly one class component, not a new dependency |
| Detecting whether `error` state serves a secondary purpose | Guessing / leaving `setError` in "just in case" | Read each component's submit-button `disabled` condition directly (Pattern 2 table) | Already done this session — conclusively, no component needs it kept |

**Key insight:** Every conversion site in this phase is a *removal-and-replacement* of existing state/UI, not new infrastructure. The only genuinely new code is the ~35-line `ErrorBoundary` component; everything else is swapping one already-proven primitive (`addToast`) in for three different existing patterns (`setError`, `alert()`, silence).

## All 20 Catch-Block Conversion Sites

Full inventory, cross-referencing 11-UI-SPEC.md's exact copy so the planner does not need to re-derive wording. All new toasts use `duration: 4000` (matching `TransactionList.js`'s existing failure-toast convention — the app's success toasts use `3000`, unchanged, not this phase's concern).

| # | File | Handler | Current pattern | New toast copy | Notes |
|---|------|---------|-----------------|-----------------|-------|
| 1 | `AccountManager.js` | `handleAdd` (add-account) | inline `setError` | `Failed to add account.` | remove `error` state per Pattern 2 |
| 2 | `AccountManager.js` | `handleDelete` timer catch (delete-rollback) | silent (implicit list-reappear) | `Failed to delete account.` | `addToast` already imported/used here for UNDO toast |
| 3 | `AccountManager.js` | `saveEdit` (`adjustAccountBalance`) — **ERR-01** | fully silent | `Failed to update account balance.` | the exact "Known Bug" target |
| 4 | `CategoryManager.js` | `handleAdd` (add-category) | inline `setError` | `Failed to add category.` | remove `error` state per Pattern 2 |
| 5 | `CategoryManager.js` | `handleDelete` timer catch (delete-rollback) | silent (implicit list-reappear) | `Failed to delete category.` | `addToast` already imported/used here for UNDO toast |
| 6 | `TransactionFlyout.js` | `executeSave` (add/edit) | inline `setError` | `Failed to save transaction.` | needs new `useToast` import; remove `error` state per Pattern 2 |
| 7 | `AddAssetFlyout.js` | `handleSubmit` (add/edit) | inline `setError` | `Failed to save asset.` | needs new `useToast` import; remove `error` state per Pattern 2 |
| 8 | `UpdatePriceModal.js` | `handleSubmit` (update) | inline `setError` | `Failed to update price.` | needs new `useToast` import; remove `error` state per Pattern 2; no existing test file |
| 9 | `Settings.js` | `handleUpdateProfile` | `alert('Failed to update profile: ' + error.message)` | `Failed to update profile.` | needs new `useToast` import (Settings.js currently imports none) |
| 10 | `Settings.js` | `handleUpdatePassword` | `alert('Failed to update password. You may need to sign out...')` | `Failed to update password. Try signing out and back in.` | **preserve the reauth hint** — the one case with a real actionable next step. The paired *success* `alert('Password updated successfully.')` on the line above is explicitly OUT OF SCOPE — do not touch it |
| 11 | `Settings.js` | `handleDeleteAccount` | `alert('Failed to delete account. You may need to sign out...')` | `Failed to delete account. Try signing out and back in.` | same reauth-hint preservation |
| 12 | `Settings.js` | `handleLogout` | fully silent | `Failed to log out.` | |
| 13-20 | `TransactionList.js` (1), `Bills.js` (3 handlers × mixed) | already toast | — | **no change** | confirmed already-consistent per CONTEXT.md item 2; `Bills.js`'s unused `type` param on `showToast` stays as-is (cosmetic, deferred) |

Sites 13-20 require zero code changes but should still be covered by the phase's "no remaining mixed toast/inline/silent-console behavior" verification pass (a grep-based audit confirming no `setError(` used for error display and no bare `alert(` remain in `src/components/features` or `src/pages`).

## Common Pitfalls

### Pitfall 1: Phase 10's 4 test files each contain an assertion that WILL fail after this phase's production changes — by design

**What goes wrong:** Running the full suite after converting production code (before updating tests) produces exactly 4 failing tests:
- `AccountManager.test.js`: `'add account — failure path (current behavior, don\'t fix): shows inline error, not a toast'` (asserts `screen.getByText('Failed to add account: network down')` exists AND `expect(mockAddToast).not.toHaveBeenCalled()`)
- `AccountManager.test.js`: `'balance adjustment — silent failure (documented gap, do NOT fix): editingId still resets, no error UI'` (asserts `document.querySelector('.text-red-600')` is absent — this doesn't directly break since toasts don't add a `.text-red-600` element, but the test's own docstring and its purpose as "documenting the gap" is now stale and should be replaced with a positive assertion that `addToast` WAS called)
- `CategoryManager.test.js`: `'add category — failure path (current behavior, don\'t fix): shows inline error'`
- `AddAssetFlyout.test.js`: `'failure path: db rejection surfaces an inline "Failed to save asset: " error'`
- `TransactionFlyout.test.js`: `'failure path (current behavior, don\'t fix): addTransaction rejecting shows the inline error text'`

**Why it happens:** These tests were deliberately written in Phase 10 to pin down and document the *pre-Phase-11* behavior, per Phase 10's own CONTEXT.md decision ("test what exists, don't fix it... this phase's tests should assert whatever the current behavior actually is"). They are correctly designed to break the moment the behavior they document changes.

**How to avoid:** This is not a regression to prevent — it's an expected, required test rewrite. Rewrite each of these 5 assertions (4 files, `AccountManager.test.js` has 2) to assert the NEW toast-based behavior instead (see Code Examples below for the exact replacement pattern). Do this as part of the same task/commit that converts the corresponding component's catch block, not as an afterthought — otherwise `npm test` will show red between the production-code commit and the test-fix commit.

**Confidence: HIGH — [VERIFIED: read all 4 test files in full this session; the exact failing assertions are quoted above verbatim from the actual files].**

### Pitfall 2: `TransactionFlyout.test.js` and `AddAssetFlyout.test.js` do not mock `ToastContext` — they will crash, not just fail assertions, once `useToast()` is added to those components

**What goes wrong:** `TransactionFlyout.test.js` line 15 has the comment `// This component never imports useToast, so ToastContext is intentionally not mocked.` Once this phase adds `import { useToast } from '../../context/ToastContext'` to `TransactionFlyout.js`, every test in that file will render the REAL (unmocked) `ToastContext`. Since no `<ToastProvider>` wraps the component in these tests, `useContext(ToastContext)` returns `undefined`, and the component's `const { addToast } = useToast();` line throws `TypeError: Cannot destructure property 'addToast' of 'useToast(...)' as it is undefined` — this crashes ALL tests in the file, not just the failure-path one, because the error occurs during initial render before any test-specific logic runs.

**Why it happens:** `useToast()` simply returns `useContext(ToastContext)`, which is `undefined` outside a `<ToastProvider>`. This is not new/surprising React behavior — it's the same reason `AccountManager.test.js`/`CategoryManager.test.js` already had to add a `ToastContext` mock (since those two already call `useToast`).

**How to avoid:** Add the identical mock block used in `AccountManager.test.js`/`CategoryManager.test.js` to both `TransactionFlyout.test.js` and `AddAssetFlyout.test.js`:
```javascript
const mockAddToast = jest.fn();
jest.mock('../../context/ToastContext', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}));
```
And add `mockAddToast.mockClear();` to each file's `beforeEach`.

**Confidence: HIGH — [VERIFIED: read both test files in full this session; the exact "intentionally not mocked" comment is quoted verbatim from `TransactionFlyout.test.js` line 15].**

### Pitfall 3: `resetMocks: true` still applies — reinstall every `.mockResolvedValue`/`.mockRejectedValue` in `beforeEach`

**What goes wrong:** Identical to Phase 9/10's verified finding — `react-scripts`' bundled Jest config hardcodes `resetMocks: true` (`node_modules/react-scripts/scripts/utils/createJestConfig.js:68`), wiping every mock's implementation before each test.

**How to avoid:** No change needed to the existing `beforeEach` blocks in the 4 test files (they already do this correctly per Phase 9/10 convention) — just carry the same discipline into any newly-added tests (delete-rollback failure cases, balance-adjustment failure case, `Settings.js` tests, `ErrorBoundary.test.js`).

**Confidence: HIGH — [VERIFIED: carried forward from Phase 9/10 RESEARCH.md, unchanged this session — confirmed still true by re-reading the 4 existing test files' `beforeEach` blocks].**

### Pitfall 4: Testing `ErrorBoundary` requires suppressing React's own noisy `console.error` output during the deliberately-thrown render

**What goes wrong:** When a test child intentionally throws during render (the standard way to test an error boundary), React itself logs the error to `console.error` at least once (in addition to whatever the boundary's own `componentDidCatch` logs) — jsdom/Jest's test output becomes cluttered with expected-but-alarming-looking stack traces, and if a test suite is configured to fail on unexpected console output, this can cause false failures.

**Why it happens:** This is standard, documented React behavior (unrelated to this being React 19) — React always logs errors caught by boundaries to the console for developer visibility, on top of whatever `componentDidCatch` does.

**How to avoid:** Spy on and mock `console.error` for the duration of the throwing test, restoring it afterward:
```javascript
test('renders fallback UI when a child throws during render', () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  render(
    <ErrorBoundary>
      <Bomb />
    </ErrorBoundary>
  );
  expect(screen.getByText('Something went sideways')).toBeInTheDocument();
  spy.mockRestore();
});
```

**Confidence: HIGH — [CITED: standard, widely-documented React Testing Library error-boundary testing pattern; corroborated via WebSearch this session].**

### Pitfall 5: `window.location.reload()` is not implemented in jsdom — clicking the Reload button in a test throws unless mocked first

**What goes wrong:** jsdom does not implement real page navigation; calling `window.location.reload()` inside a test (e.g., by firing a click on the "Reload page" button) throws `Error: Not implemented: window.location.reload` (jsdom's default stub throws rather than silently no-op-ing).

**How to avoid:** Replace `window.location` with a stub before the click, in the specific test that exercises the button:
```javascript
test('Reload page button calls window.location.reload', () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const reloadMock = jest.fn();
  const originalLocation = window.location;
  delete window.location;
  window.location = { ...originalLocation, reload: reloadMock };

  render(<ErrorBoundary><Bomb /></ErrorBoundary>);
  fireEvent.click(screen.getByText('Reload page'));

  expect(reloadMock).toHaveBeenCalledTimes(1);

  window.location = originalLocation;
  spy.mockRestore();
});
```

**Confidence: HIGH — [CITED: standard, widely-documented jsdom `window.location.reload` testing workaround].**

### Pitfall 6: `App.test.js` does NOT need updating

**What goes wrong (hypothetical, ruled out):** One might assume wrapping `<AnimatedRoutes />` in a new `ErrorBoundary` risks breaking `App.test.js`'s existing `'unauthenticated session redirects to the Login page'` test.

**Why it's not actually a risk:** `ErrorBoundary.render()` returns `this.props.children` unchanged whenever `hasError` is `false` (the default/non-error state) — it is a pure passthrough with zero DOM footprint of its own. `App.test.js`'s existing test never triggers a render error, so `ErrorBoundary` is transparent to it. **No change to `App.test.js` is required or expected.**

**Confidence: HIGH — [VERIFIED: read `App.test.js` in full this session; confirmed the passthrough behavior is unconditional when `hasError` is false].**

## Code Examples

### `ErrorBoundary.test.js` — full RTL suite (execution-pattern, not yet run in this repo)

```javascript
// Source: hand-written, standard RTL error-boundary testing pattern,
// combining Pitfall 4 (console.error spy) and Pitfall 5 (window.location stub)
import { render, screen, fireEvent } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary';

function Bomb() {
  throw new Error('boom');
}

test('renders children normally when no error occurs', () => {
  render(
    <ErrorBoundary>
      <div>All good</div>
    </ErrorBoundary>
  );
  expect(screen.getByText('All good')).toBeInTheDocument();
});

test('renders the fallback UI when a descendant throws during render', () => {
  const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

  render(
    <ErrorBoundary>
      <Bomb />
    </ErrorBoundary>
  );

  expect(screen.getByText('Something went sideways')).toBeInTheDocument();
  expect(screen.getByText(/This page hit a snag/)).toBeInTheDocument();
  expect(screen.getByText('Reload page')).toBeInTheDocument();
  expect(consoleSpy).toHaveBeenCalled(); // componentDidCatch logged it

  consoleSpy.mockRestore();
});

test('Reload page button calls window.location.reload', () => {
  const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const reloadMock = jest.fn();
  const originalLocation = window.location;
  delete window.location;
  window.location = { ...originalLocation, reload: reloadMock };

  render(
    <ErrorBoundary>
      <Bomb />
    </ErrorBoundary>
  );
  fireEvent.click(screen.getByText('Reload page'));

  expect(reloadMock).toHaveBeenCalledTimes(1);

  window.location = originalLocation;
  consoleSpy.mockRestore();
});
```

### Rewriting `AccountManager.test.js`'s 2 stale "don't fix" tests

```javascript
// REPLACES: 'add account — failure path (current behavior, don\'t fix): shows inline error, not a toast'
test('add account — failure path: shows a toast, not inline error text', async () => {
  db.addAccount.mockRejectedValue(new Error('network down'));
  setup();

  fireEvent.change(screen.getByLabelText('Account Name'), { target: { value: 'Vacation Fund' } });
  fireEvent.change(screen.getByLabelText('Starting Balance'), { target: { value: '250' } });
  fireEvent.click(screen.getByText('Add Account'));

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to add account.', duration: 4000 })
  ));
  expect(screen.queryByText(/Failed to add account: network down/)).not.toBeInTheDocument();
});

// REPLACES: 'balance adjustment — silent failure (documented gap, do NOT fix): editingId still resets, no error UI'
test('balance adjustment — failure now shows a toast (ERR-01 fix)', async () => {
  db.adjustAccountBalance.mockRejectedValue(new Error('write failed'));
  setup();

  fireEvent.click(screen.getByTitle('Adjust Balance'));
  const balanceInput = screen.getAllByDisplayValue('100')[0];
  fireEvent.change(balanceInput, { target: { value: '175' } });

  const confirmBtn = document.querySelector('.text-green-500');
  fireEvent.click(confirmBtn);

  await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'Failed to update account balance.', duration: 4000 })
  ));
  expect(screen.getByTitle('Adjust Balance')).toBeInTheDocument(); // editingId still resets
});
```
Note: `mockAddToast` is already declared and cleared in `beforeEach` for this file — no new mock setup needed, only new assertions. The `mockAddToast.mockClear()` in `beforeEach` means each test's `toHaveBeenCalledWith` checks only that test's own calls, so the pre-existing delete-undo toast test at the top of the file is unaffected.

### New delete-rollback failure test (net-new coverage, `AccountManager.test.js`/`CategoryManager.test.js`)

```javascript
describe('undo-delete lifecycle with fake timers', () => {
  // ... existing tests unchanged ...

  test('timer fires and deleteAccount rejects — toast shown, item stays hidden per current rollback logic', async () => {
    db.deleteAccount.mockRejectedValue(new Error('permission denied'));
    setup();

    const trashBtn = document.querySelector('.hover\\:text-red-500');
    fireEvent.click(trashBtn);

    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockAddToast).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Failed to delete account.', duration: 4000 })
    );
  });
});
```

## State of the Art

Not applicable — this phase does not touch any fast-moving dependency or introduce a new pattern that has an "old way" to contrast against within this codebase's own history. The toast primitive, the `console.error`-first convention, and React's class-component error-boundary contract are all stable, unchanged patterns.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | React 19.2.7 has not changed the fundamental error-boundary contract (`getDerivedStateFromError`/`componentDidCatch`, class-component-only, no hook equivalent) from prior React versions | `## Architecture Patterns` § Pattern 3 | Low — corroborated via WebSearch this session against multiple sources describing React 19's error-boundary behavior; React 19's changes in this area are additive (root-level `onCaughtError`/`onUncaughtError`/`onRecoverableError` options passed to `createRoot`, not used by this app's `index.js` and not required for this phase's scope) rather than a breaking change to the class-component boundary contract itself |

**If this table is empty:** N/A — one low-risk assumption logged above; everything else in this research was verified by directly reading the actual files in this repository this session.

## Open Questions

None outstanding. Every question the orchestrator explicitly asked to have researched was resolved with a definitive, verified answer this session:
1. "Is `error` state used for anything besides display in the 5 inline components?" → No, in all 5 (Pattern 2 table).
2. "Do Phase 10's existing tests assert on old behavior that will break?" → Yes, exactly 5 assertions across 4 files (Pitfall 1), all identified and rewrite patterns provided.
3. "What test coverage does this phase's production-code changes need?" → Full site-by-site table above (20 sites) plus the `ErrorBoundary` test suite; existing test files need both rewritten assertions (Pitfall 1) and new `ToastContext` mocks (Pitfall 2) where missing.

## Environment Availability

Not applicable — this phase has no external tool/service dependencies beyond the already-installed, already-verified Node/React/Jest/RTL toolchain confirmed working in Phase 9 and Phase 10's research sessions (unchanged since, per `package.json` re-read this session).

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Jest 27.5.1, via `react-scripts test` (CRA's bundled preset; no standalone `jest.config.*`) [VERIFIED: carried forward, `package.json` unchanged since Phase 9/10] |
| Config file | none — `resetMocks: true` is a critical hardcoded default (see Common Pitfalls) |
| Quick run command | `CI=true npx react-scripts test --watchAll=false <path-to-file>` |
| Full suite command | `CI=true npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ERR-01 | `adjustAccountBalance` failure shows toast, not silence | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/features/AccountManager.test.js` | ✅ exists — rewrite 1 assertion |
| ERR-02 | All 20 catch-block sites use `addToast` consistently | unit/component | Per-file commands below | ✅/❌ mixed — see per-site table |
| ERR-03 | `ErrorBoundary` catches render errors, shows recoverable fallback | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/layout/ErrorBoundary.test.js` | ❌ Wave 0 — this phase creates it |

Per-component commands for ERR-02 verification:
- `CI=true npx react-scripts test --watchAll=false src/components/features/AccountManager.test.js`
- `CI=true npx react-scripts test --watchAll=false src/components/features/CategoryManager.test.js`
- `CI=true npx react-scripts test --watchAll=false src/components/features/TransactionFlyout.test.js`
- `CI=true npx react-scripts test --watchAll=false src/components/features/AddAssetFlyout.test.js`
- `CI=true npx react-scripts test --watchAll=false src/components/features/UpdatePriceModal.test.js` (new file — no test existed before this phase for this component)
- `CI=true npx react-scripts test --watchAll=false src/pages/Settings.test.js` (new file — no test existed before this phase for this page)

### Sampling Rate

- **Per task commit:** Run the single test file the task touched
- **Per wave merge:** `CI=true npm test` (full suite — must stay green, including all of Phase 9's and Phase 10's suites, per the phase's own success criterion #4)
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `src/components/layout/ErrorBoundary.test.js` — covers ERR-03 (component + test file both net-new)
- [ ] `src/components/features/UpdatePriceModal.test.js` — net-new, no prior test file existed for this component (needed to cover site #8's toast conversion and the component's other basic flows, since this phase touches production code here for the first time)
- [ ] `src/pages/Settings.test.js` — net-new, no prior test file existed for `Settings.js` (needed to cover sites #9-12)
- [ ] No shared fixtures/framework install needed — matches this codebase's established "no shared `__fixtures__` directory" convention (Phase 9/10)

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No | Unchanged this phase — `Settings.js`'s auth flows (`updateUserPassword`, `deleteUserAccount`, `logout`) are not modified in their auth logic, only their error-feedback presentation |
| V3 Session Management | No | Unaffected |
| V4 Access Control | No | Unaffected |
| V5 Input Validation | No | This phase touches only error-*feedback* paths (what happens after a call already failed), not input validation or the shape of data sent to `db.js`/Firebase — no new input surface introduced |
| V6 Cryptography | No | Unaffected |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Information disclosure via error messages (leaking raw `err.message`/stack traces to end users) | Information Disclosure | **Already the correct pattern in this phase's design** — 11-UI-SPEC.md's copywriting contract explicitly forbids raw `err.message` interpolation in user-facing toast copy (rule #2: "No raw `err.message` concatenation into user-facing copy... keep `console.error(context, err)` as the technical log, unchanged"). This phase's conversions actively IMPROVE this posture versus the current `Settings.js` `alert('Failed to update profile: ' + error.message)` pattern, which does leak raw Firebase error messages to the user today — the toast conversion removes that leak |
| Uncaught exceptions crashing the entire client-side session (denial of service via a single malformed data record triggering a render crash) | Denial of Service | The new `ErrorBoundary` is the direct mitigation ERR-03 exists to add — contains the blast radius of a single render crash to a recoverable fallback screen instead of a blank/unusable app |

No new input surfaces, no new authentication/authorization logic, no new cryptographic operations. This phase's security-relevant improvement is incidental (removing a minor information-disclosure pattern in `Settings.js`'s old `alert()` calls) rather than a primary goal.

## Sources

### Primary (HIGH confidence — verified by reading this repo's actual files this session)

- `src/context/ToastContext.js` — read in full, confirmed `addToast` signature and toast-stack rendering placement relative to `children`
- `src/components/features/AccountManager.js`, `CategoryManager.js`, `TransactionFlyout.js`, `AddAssetFlyout.js`, `UpdatePriceModal.js` — read in full, confirmed every catch-block site, every `error`-state usage, every submit-button `disabled` condition
- `src/pages/Settings.js`, `src/pages/Bills.js` — read in full, confirmed all `alert()`/`showToast` sites and Bills.js's already-consistent toast usage
- `src/App.js` — read in full, confirmed `AnimatedRoutes`/`ToastProvider` nesting for `ErrorBoundary` placement
- `src/components/layout/AuthGuard.js` — read, confirmed structural-wrapper file-location convention
- `src/components/ui/button.js` — read in full, confirmed `size="lg"`/`variant="default"` produces `h-12 rounded-full px-8 text-base font-semibold`
- `src/index.js` — read, confirmed `createRoot` (React 19 API) usage and `StrictMode` wrapping (irrelevant to RTL tests, which don't wrap in `StrictMode` by default)
- `src/components/features/AccountManager.test.js`, `CategoryManager.test.js`, `TransactionFlyout.test.js`, `AddAssetFlyout.test.js` — read in full, confirmed the exact 5 stale assertions and the 2 missing `ToastContext` mocks
- `src/App.test.js` — read, confirmed `ErrorBoundary`'s passthrough behavior poses no risk to this existing test
- `grep -rln "extends React.Component"` across `src/` — confirmed zero existing class components in this codebase, corroborating CONTEXT.md's "one class component" framing
- `.planning/codebase/CONCERNS.md`, `CONVENTIONS.md` — re-read for this phase, confirmed the exact "Inconsistent error surfacing," "Silent balance-adjustment failure," and "No error boundary component" findings this phase closes
- `.planning/phases/09-core-data-layer-test-coverage/09-RESEARCH.md`, `.planning/phases/10-write-path-component-test-coverage/10-RESEARCH.md` — re-read for this phase, `resetMocks: true` pitfall and mock-boundary conventions carried forward unchanged
- `package.json` — re-read, confirmed no version drift since Phase 9/10 (react 19.2.7, framer-motion ^12.0.0, lucide-react ^0.400.0, @testing-library/react 16.3.2, no new deps needed)

### Secondary (MEDIUM confidence)

- React error-boundary contract (`getDerivedStateFromError`/`componentDidCatch`, class-component-only) [CITED: react.dev / legacy.reactjs.org, corroborated via WebSearch this session] — extremely well-established, stable API surface, not independently re-verified against the live react.dev site this session but consistent across every source returned
- Standard RTL error-boundary testing pattern (console.error spy + thrown-child component) [CITED: WebSearch this session, corroborated across multiple sources] — a widely-documented community pattern, not React's own official test recipe but consistent with how React's own test suite tests error boundaries internally

### Tertiary (LOW confidence)

None.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — zero new dependencies, all versions re-verified against `package.json` this session
- Architecture (ErrorBoundary + toast conversion): HIGH — every catch-block site, every `error`-state usage, and the ErrorBoundary placement rationale were verified by directly reading this repo's actual source files this session
- Pitfalls (stale tests, missing ToastContext mocks, jsdom quirks): HIGH — the 4 stale test files and 2 missing mocks were read and confirmed verbatim this session; the jsdom/console.error pitfalls are standard, well-documented RTL patterns

**Research date:** 2026-07-11
**Valid until:** 2026-08-10 (30 days — stable, no fast-moving dependencies; re-verify if `react`, `react-scripts`, or any of the 9 touched files change materially before this phase executes)
