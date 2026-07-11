---
phase: 11-error-handling-resilience
plan: 02
subsystem: ui
tags: [react, jest, react-testing-library, toast, error-handling]

# Dependency graph
requires:
  - phase: 11-error-handling-resilience (plan 01)
    provides: ToastContext mock pattern precedent (AccountManager.test.js/CategoryManager.test.js), addToast conversion pattern
provides:
  - "TransactionFlyout.js, AddAssetFlyout.js, UpdatePriceModal.js all standardized onto addToast for save/update error feedback (ERR-02)"
  - "UpdatePriceModal.test.js — first-ever test coverage for this component"
  - "ToastContext test-mock pattern extended to Portfolio.test.js (downstream consumer of the converted components)"
affects: [11-03-error-handling-resilience, 11-04-error-handling-resilience]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Inline setError + JSX error box removed in favor of addToast({ message, duration: 4000 }) immediately after console.error(...), matching TransactionList.js's established convention"
    - "jest.mock('.../ToastContext', () => ({ useToast: () => ({ addToast: mockAddToast }) })) with mockAddToast.mockClear() in beforeEach — added to every test file (direct or indirect) that renders a component now calling useToast()"

key-files:
  created:
    - src/components/features/UpdatePriceModal.test.js
  modified:
    - src/components/features/TransactionFlyout.js
    - src/components/features/TransactionFlyout.test.js
    - src/components/features/AddAssetFlyout.js
    - src/components/features/AddAssetFlyout.test.js
    - src/components/features/UpdatePriceModal.js
    - src/pages/Portfolio.test.js

key-decisions:
  - "Followed 11-RESEARCH.md's site-by-site table and 11-UI-SPEC.md's exact copy verbatim for all 3 conversions — no deviations in the production-code transform itself"
  - "Fixed Portfolio.test.js (not in plan's files_modified) — Portfolio.js renders both AddAssetFlyout and UpdatePriceModal, and once those gained useToast(), Portfolio.test.js crashed with the same 'Cannot destructure addToast' error the plan flagged for TransactionFlyout.test.js/AddAssetFlyout.test.js. Applied the identical mock fix (Rule 1 — bug introduced by this plan's own changes, caught by the full-suite run)."

patterns-established:
  - "Any test file that renders a component consuming useToast() (directly or via a child component) must mock ToastContext, even if that test file's own component-under-test doesn't call the hook itself"

requirements-completed: [ERR-02]

coverage:
  - id: D1
    description: "TransactionFlyout.js's save/edit catch calls addToast instead of inline setError; dead error state and JSX removed"
    requirement: "ERR-02"
    verification:
      - kind: unit
        ref: "src/components/features/TransactionFlyout.test.js#failure path: shows a toast, not inline error text"
        status: pass
    human_judgment: false
  - id: D2
    description: "AddAssetFlyout.js's save catch calls addToast instead of inline setError; dead error state and JSX removed"
    requirement: "ERR-02"
    verification:
      - kind: unit
        ref: "src/components/features/AddAssetFlyout.test.js#failure path: db rejection shows a toast, not an inline error"
        status: pass
    human_judgment: false
  - id: D3
    description: "UpdatePriceModal.js's update catch calls addToast instead of inline setError; dead error state and JSX removed; net-new test file created"
    requirement: "ERR-02"
    verification:
      - kind: unit
        ref: "src/components/features/UpdatePriceModal.test.js#happy path: submitting a new value logs price history, updates the asset, and closes"
        status: pass
      - kind: unit
        ref: "src/components/features/UpdatePriceModal.test.js#failure path: addAssetPriceHistory rejecting shows a toast, not inline error, and does not close"
        status: pass
    human_judgment: false
  - id: D4
    description: "Full suite stays green (including Phase 9/10/11-01's suites and the downstream Portfolio.test.js consumer)"
    verification:
      - kind: unit
        ref: "CI=true npm test (20 suites, 153 tests)"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-07-11
status: complete
---

# Phase 11 Plan 2: TransactionFlyout/AddAssetFlyout/UpdatePriceModal Toast Standardization Summary

**Converted the 3 remaining inline-`setError` catch blocks (TransactionFlyout, AddAssetFlyout, UpdatePriceModal) to `addToast`, closing this trio's share of ERR-02, and created UpdatePriceModal's first-ever test file.**

## Performance

- **Duration:** ~12 min
- **Started:** 2026-07-11T11:07:59Z (session start, per STATE.md)
- **Completed:** 2026-07-11T11:20:27Z
- **Tasks:** 3 (plus 1 auto-fixed deviation)
- **Files modified:** 7 (6 planned + 1 deviation fix)

## Accomplishments
- `TransactionFlyout.js`'s `executeSave` catch now calls `addToast({ message: 'Failed to save transaction.', duration: 4000 })`; dead `error` state/JSX removed
- `AddAssetFlyout.js`'s `handleSubmit` catch now calls `addToast({ message: 'Failed to save asset.', duration: 4000 })`; dead `error` state/JSX removed
- `UpdatePriceModal.js`'s `handleSubmit` catch now calls `addToast({ message: 'Failed to update price.', duration: 4000 })`; dead `error` state (and both its reset call-sites) and JSX removed
- `UpdatePriceModal.test.js` created from scratch — happy path (addAssetPriceHistory → updateAsset → onClose) and toast failure path, closing the Wave 0 gap flagged in 11-VALIDATION.md
- `TransactionFlyout.test.js`/`AddAssetFlyout.test.js` gained working `ToastContext` mocks (previously absent — both would have crashed on render) and their stale "current behavior, don't fix" assertions were rewritten to assert toast behavior
- Full suite green: 20 suites / 153 tests (up from 19/151 after Plan 01 — UpdatePriceModal.test.js added 2 new tests)

## Task Commits

Each task was committed atomically:

1. **Task 1: TransactionFlyout.js — add useToast, convert catch, remove dead state; add ToastContext mock + rewrite stale test (ERR-02)** - `0167b98` (feat)
2. **Task 2: AddAssetFlyout.js — add useToast, convert catch, remove dead state; add ToastContext mock + rewrite stale test (ERR-02)** - `63147bd` (feat)
3. **Task 3: UpdatePriceModal.js — add useToast, convert catch, remove dead state; create net-new UpdatePriceModal.test.js (ERR-02)** - `511aae7` (feat)

**Deviation fix:** `df314d6` (fix — Rule 1, see Deviations below)

**Plan metadata:** (this commit)

## Files Created/Modified
- `src/components/features/TransactionFlyout.js` - Added `useToast` import + `addToast` destructure; converted `executeSave` catch; removed `error` state, reset call, and JSX error box
- `src/components/features/TransactionFlyout.test.js` - Added `ToastContext` mock (removed stale "intentionally not mocked" comment); added `mockAddToast.mockClear()`; rewrote the failure-path test to assert toast behavior
- `src/components/features/AddAssetFlyout.js` - Added `useToast` import + `addToast` destructure; converted `handleSubmit` catch; removed `error` state, reset call, and JSX error box
- `src/components/features/AddAssetFlyout.test.js` - Added `ToastContext` mock (previously entirely absent); added `mockAddToast.mockClear()`; rewrote the failure-path test to assert toast behavior
- `src/components/features/UpdatePriceModal.js` - Added `useToast` import + `addToast` destructure; converted `handleSubmit` catch; removed `error` state and both its reset call-sites (`isOpen` effect + try-block start), and JSX error box
- `src/components/features/UpdatePriceModal.test.js` - **NEW.** First-ever test coverage: happy path (asserts `addAssetPriceHistory`/`updateAsset` calls and `onClose`) and toast failure path
- `src/pages/Portfolio.test.js` - Added `ToastContext` mock + `mockAddToast.mockClear()` (deviation fix, see below)

## Decisions Made
- Followed 11-RESEARCH.md's site-by-site table and 11-UI-SPEC.md's exact copy verbatim for all 3 conversions — no deviations in the production-code transform itself, matching Plan 01's precedent.
- Used `screen.getByRole('button', { name: 'Update Price' })` instead of `getByText('Update Price')` in the new `UpdatePriceModal.test.js`, since the modal's `<h2>` heading and the submit button share the exact same text — `getByText` throws a multiple-elements-found error.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed Portfolio.test.js crash caused by this plan's own AddAssetFlyout/UpdatePriceModal changes**
- **Found during:** Task 3 (full-suite verification, `CI=true npm test`, after all 3 tasks committed)
- **Issue:** `Portfolio.js` renders both `AddAssetFlyout` and `UpdatePriceModal` directly. `Portfolio.test.js` (a pre-existing test file, not listed in this plan's `files_modified`) had no `ToastContext` mock. Once `AddAssetFlyout.js` gained `useToast()` in Task 2, `Portfolio.test.js` began crashing with `TypeError: Cannot destructure property 'addToast' of '(0 , _ToastContext.useToast)(...)' as it is undefined` — the exact failure mode 11-RESEARCH.md's Pitfall 2 predicted for `TransactionFlyout.test.js`/`AddAssetFlyout.test.js`, but manifesting one level up in a page test that wasn't in scope for direct planning.
- **Fix:** Added the identical `ToastContext` mock block (`mockAddToast`, cleared in `beforeEach`) used throughout this phase to `src/pages/Portfolio.test.js`.
- **Files modified:** `src/pages/Portfolio.test.js`
- **Verification:** `CI=true npx react-scripts test --watchAll=false src/pages/Portfolio.test.js` — 3/3 green; full suite re-run — 20/20 suites, 153/153 tests green.
- **Committed in:** `df314d6`

---

**Total deviations:** 1 auto-fixed (Rule 1 — bug caused by this plan's own production changes, surfaced only by running the full suite as required by verification step)
**Impact on plan:** Necessary for the plan's own "full suite stays green" success criterion. No scope creep — the fix is a test-only mock addition, mechanically identical to the pattern already applied to the 2 files the plan did scope.

## Issues Encountered
- Two intermittent full-suite failures were observed on the first `CI=true npm test` run before the Portfolio.test.js fix (once reported against `CategoryManager.test.js`, once against `Portfolio.test.js` itself) — both were the same root-cause crash in `Portfolio.test.js` surfacing nondeterministically depending on Jest's parallel worker scheduling (the crash's `console.error` output was attributed to whichever suite happened to log adjacent to it in the interleaved output stream). Isolated runs of `CategoryManager.test.js` were always green; the actual failure was consistently reproducible only in `Portfolio.test.js`. Resolved by the Rule 1 fix above; two subsequent full-suite runs were both clean 20/20 green.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- ERR-02's `TransactionFlyout.js`/`AddAssetFlyout.js`/`UpdatePriceModal.js` share is fully closed — no remaining inline `setError` or dead error-display state in any of the 3 files.
- Plan 11-03 (`Settings.js`'s `alert()` → `addToast` conversion) and Plan 11-04 (new `ErrorBoundary` component) are unblocked — this plan's changes don't touch either target.
- Worth flagging forward: any future phase that adds a new test file rendering `AddAssetFlyout`, `TransactionFlyout`, or `UpdatePriceModal` (directly or via a parent page) must include the `ToastContext` mock from the start, per the pattern established in this plan's deviation fix.

---
*Phase: 11-error-handling-resilience*
*Completed: 2026-07-11*

## Self-Check: PASSED

All 7 modified/created files verified present on disk; all 4 task/deviation commit hashes (0167b98, 63147bd, 511aae7, df314d6) verified present in git log.
