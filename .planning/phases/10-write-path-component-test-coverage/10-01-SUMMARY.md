---
phase: 10-write-path-component-test-coverage
plan: 01
subsystem: testing
tags: [jest, react-testing-library, fake-timers, jest-automock, react]

# Dependency graph
requires:
  - phase: 09-core-data-layer-test-coverage
    provides: "db.js's addAccount/deleteAccount/adjustAccountBalance already unit-tested; component tests only assert call shape, not internal correctness"
provides:
  - "src/components/features/AccountManager.test.js — 13 passing tests covering add/edit/delete accounts, balance adjustment, and the full optimistic-delete-with-undo lifecycle"
  - "Regression guard documenting AccountManager's un-cancelable-timer gap (setTimeout with no lifecycle cleanup) flagged in CONCERNS.md"
affects: [11-error-handling-standardization, 12-firestore-rules-test-suite]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "jest.mock('../../lib/db') automock + beforeEach .mockResolvedValue reinstallation (CRA resetMocks:true wipes factory state between tests)"
    - "Fake-timer undo-lifecycle testing: jest.useFakeTimers() scoped to a nested describe, capturing the mocked addToast's onAction callback to simulate clicking UNDO without rendering the real ToastProvider"
    - "document.querySelector('.hover\\:text-red-500') escaped-class selector for icon-only buttons with no accessible name"

key-files:
  created: [src/components/features/AccountManager.test.js]
  modified: []

key-decisions:
  - "Unmount test asserts deleteAccount WAS called after the timer fires post-unmount (RESEARCH.md's execution-verified Critical Correction), not CONTEXT.md's original incorrect assumption that unmounting cancels the pending delete — AccountManager.js's setTimeout has no lifecycle cleanup"
  - "Balance-adjustment silent-failure test asserts absence of a .text-red-600 element rather than presence of an error message, since the component's catch block has no setError/toast call at all — positively documents the CONCERNS.md 'Known Bug' gap for Phase 11 (ERR-01)"
  - "Added an optional 5th fake-timer case (multiple pending deletes are independent) beyond the plan's 4 required/optional cases, since RESEARCH.md flagged it as low-marginal-cost given the proven pattern"

patterns-established:
  - "Test fixture account names avoid text collision with static UI chrome (e.g. 'Primary Checking' not bare 'Checking', which collides with the account-type Select's default rendered value)"

requirements-completed: [TEST-03]

coverage:
  - id: D1
    description: "AccountManager add-account flow: happy path (correct addAccount call shape, form reset, Sheet close), submit-disabled gating, and failure path (inline error, not toast)"
    requirement: "TEST-03"
    verification:
      - kind: unit
        ref: "src/components/features/AccountManager.test.js#add account, happy path / submit disabled / failure path"
        status: pass
    human_judgment: false
  - id: D2
    description: "AccountManager balance-adjustment flow: happy path, no-op on unchanged value, invalid input guard, silent-failure gap (documented, not fixed), and cancel-edit"
    requirement: "TEST-03"
    verification:
      - kind: unit
        ref: "src/components/features/AccountManager.test.js#balance adjustment / cancel edit tests"
        status: pass
    human_judgment: false
  - id: D3
    description: "AccountManager optimistic-delete-with-undo lifecycle: optimistic hide, undo-cancels, timer-fires-without-undo, and unmount-before-timer-fires (verified-true: delete still proceeds)"
    requirement: "TEST-03"
    verification:
      - kind: unit
        ref: "src/components/features/AccountManager.test.js#undo-delete lifecycle with fake timers"
        status: pass
    human_judgment: false
  - id: D4
    description: "AccountManager empty state renders 'No accounts found'"
    requirement: "TEST-03"
    verification:
      - kind: unit
        ref: "src/components/features/AccountManager.test.js#empty state"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-07-11
status: complete
---

# Phase 10 Plan 01: AccountManager Write-Path Test Coverage Summary

**Added `src/components/features/AccountManager.test.js` (13 tests) covering add/edit/delete accounts, balance adjustment, and the full optimistic-delete-with-undo lifecycle — including a corrected regression guard proving the component's `setTimeout` cannot be canceled by unmounting.**

## Performance

- **Duration:** 12 min
- **Started:** 2026-07-11T09:41:00Z
- **Completed:** 2026-07-11T09:53:00Z
- **Tasks:** 2
- **Files modified:** 1 (new file)

## Accomplishments
- 9 tests covering add-account (happy/disabled/failure), balance-adjustment (happy/no-op/invalid/silent-failure/cancel), and empty state
- 4 tests covering the optimistic-delete-with-undo fake-timer lifecycle, including the RESEARCH.md-verified unmount correction
- Zero production code changes — `AccountManager.js` is byte-for-byte unmodified (confirmed via `git diff` showing no changes)
- Full suite (16 suites / 122 tests) remains green

## Task Commits

Each task was committed atomically:

1. **Task 1: Mock architecture + add/edit/balance-adjustment/empty-state tests** - `d32deaf` (test)
2. **Task 2: Optimistic-delete-with-undo fake-timer lifecycle** - `455fa2b` (test)

**Plan metadata:** (this commit)

## Files Created/Modified
- `src/components/features/AccountManager.test.js` - New test file: context-hook mocks (FinanceContext/AuthContext/ToastContext), `jest.mock('../../lib/db')` automock with `beforeEach` reinstallation, `baseAccount` fixture, `setup()` helper, 13 test cases across flat top-level tests plus one `describe('undo-delete lifecycle with fake timers', ...)` block

## Decisions Made
- Followed RESEARCH.md's Critical Correction: the unmount test case asserts `deleteAccount` **was** called after the timer fires post-unmount, not that it was prevented — `AccountManager.js`'s bare `setTimeout` has no `useEffect` cleanup or `isMounted` guard, so unmounting cannot cancel the pending delete. This is the verified-true current behavior, not a bug fix.
- Included the optional "multiple pending deletes are independent" test case (RESEARCH.md flagged it as low-marginal-cost) as a 4th case beyond the 3 required fake-timer scenarios.
- Balance-adjustment happy-path test locates the confirm/cancel icon buttons via `.text-green-500`/`.text-red-500` class selectors (no accessible name exists on these icon-only buttons), matching the plan's guidance to distinguish them by their color styling.

## Deviations from Plan

None - plan executed exactly as written. All 9 Task 1 test cases and all required Task 2 test cases (plus the optional 4th) are present and pass. `AccountManager.js` was not modified.

## Issues Encountered

None. The plan's RESEARCH.md and PATTERNS.md provided copy-adaptable, execution-verified code for every mechanic used (automock reinstallation, fake-timer flushing with two microtask ticks, escaped-class selectors, the Critical Correction's exact assertion direction) — no debugging iteration was needed beyond an initial missing `act` import, caught immediately by the first test run.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- `AccountManager.test.js` is complete and green; TEST-03 is satisfied.
- The `text-red-600` absence assertion in the silent-failure test gives Phase 11 (ERR-01) a concrete regression guard to flip once balance-adjustment error feedback is standardized.
- This plan runs in the same wave as 3 sibling plans (TransactionFlyout, AddAssetFlyout, CategoryManager test coverage) — no blockers for those; each targets an independent component file.

## Self-Check: PASSED

- FOUND: src/components/features/AccountManager.test.js
- FOUND: d32deaf (git log)
- FOUND: 455fa2b (git log)

---
*Phase: 10-write-path-component-test-coverage*
*Completed: 2026-07-11*
