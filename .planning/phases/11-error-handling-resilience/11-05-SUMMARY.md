---
phase: 11-error-handling-resilience
plan: 5
subsystem: auth
tags: [react, error-handling, toast, information-disclosure, gap-closure]

# Dependency graph
requires:
  - phase: 11-error-handling-resilience (Plan 11-03)
    provides: "The addToast + console.error catch-block conversion pattern proven on Settings.js, this plan's direct template"
provides:
  - "Login.js and Register.js's 4 auth catch blocks converted from raw-err.message inline setError to addToast, closing 11-VERIFICATION.md's ERR-02 gap"
  - "ERR-02 now fully and literally satisfied: zero mutation catch blocks in src/components/features or src/pages remain unconverted"
affects: [error-handling-resilience, auth-pages]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Auth-page catch blocks: console.error(contextMessage, err) then addToast({ message: fixedGenericCopy, duration: 4000 }) — never interpolate err.message into user-facing text"
    - "Dead display-only error state removed entirely when no secondary use (Login.js); kept when it also serves an unrelated, in-scope-untouched synchronous validation (Register.js's password-length check)"

key-files:
  created:
    - src/pages/Login.test.js
    - src/pages/Register.test.js
  modified:
    - src/pages/Login.js
    - src/pages/Register.js

key-decisions:
  - "Login.js's error state removed entirely (display-only, no secondary use — matches Plan 11-01's AccountManager precedent)"
  - "Register.js's error state, its 2 setError('') resets, and its inline JSX kept untouched because they also drive the synchronous pre-submit password-length validation — same out-of-scope precedent 11-VERIFICATION.md applied to AddTransactionPanel.js's validation alert"

requirements-completed: [ERR-02]

coverage:
  - id: D1
    description: "Login.js's handleSubmit and handleGoogleSignIn catch blocks call addToast with fixed generic copy instead of leaking err.message; error state and its JSX fully removed"
    requirement: "ERR-02"
    verification:
      - kind: unit
        ref: "src/pages/Login.test.js#handleSubmit failure: shows a toast, no raw error.message leaked"
        status: pass
      - kind: unit
        ref: "src/pages/Login.test.js#handleGoogleSignIn failure: shows a toast, no raw error.message leaked"
        status: pass
    human_judgment: false
  - id: D2
    description: "Register.js's handleSubmit and handleGoogleSignIn catch blocks call addToast with fixed generic copy; password-length validation's setError/JSX path left fully untouched and regression-tested"
    requirement: "ERR-02"
    verification:
      - kind: unit
        ref: "src/pages/Register.test.js#handleSubmit failure: shows a toast, no raw error.message leaked"
        status: pass
      - kind: unit
        ref: "src/pages/Register.test.js#handleGoogleSignIn failure: shows a toast, no raw error.message leaked"
        status: pass
      - kind: unit
        ref: "src/pages/Register.test.js#password-length validation: stays inline, does not call addToast or register"
        status: pass
    human_judgment: false

# Metrics
duration: 10min
completed: 2026-07-11
status: complete
---

# Phase 11 Plan 5: Login/Register ERR-02 Gap Closure Summary

**Converted Login.js's and Register.js's 4 auth catch blocks (login, googleSignIn x2, register) from raw-`err.message`-leaking inline `setError` to `addToast`, closing the last gap 11-VERIFICATION.md found in Phase 11's ERR-02 scope.**

## Performance

- **Duration:** 10 min
- **Started:** 2026-07-11T11:55:00Z
- **Completed:** 2026-07-11T12:05:31Z
- **Tasks:** 2
- **Files modified:** 4 (2 modified, 2 created)

## Accomplishments
- Login.js: both catch blocks (`handleSubmit`, `handleGoogleSignIn`) now call `console.error` then `addToast({ message: <fixed generic copy>, duration: 4000 })`; the now-fully-dead `error` state, its 2 resets, and its inline JSX block removed entirely
- Register.js: both catch blocks converted identically; the `error` state, its 2 resets, and its inline JSX are deliberately kept because they also drive the unrelated, out-of-scope synchronous password-length validation (`if (password.length < 6) { return setError(...) }`)
- No raw `err.message` reaches any user-facing string in either file — confirmed via grep (0 matches in both)
- ERR-02 is now fully and literally satisfied: every mutation catch block in `src/components/features` and `src/pages` uses `addToast`, zero remaining exceptions
- `Login.test.js`/`Register.test.js` created net-new, following `Settings.test.js`'s ToastContext-mock-reinstalled-in-`beforeEach` pattern; both pages had zero prior test coverage

## Task Commits

Each task was committed atomically:

1. **Task 1: Login.js — convert 2 catch blocks to addToast, remove now-fully-dead error state** - `2b8088e` (fix)
2. **Task 2: Register.js — convert 2 catch blocks to addToast, keep error state for validation** - `e3f9e54` (fix)

**Plan metadata:** (this commit, docs: complete plan)

_Note: Both tasks used `tdd="true"` framing (behavior specified before implementation) but were executed as direct fix commits rather than separate RED/GREEN commits, matching this same phase's prior plans' convention for small, well-scoped conversions with net-new test files._

## Files Created/Modified
- `src/pages/Login.js` - `useToast` import + `addToast` in both catch blocks; `error` state, its resets, and JSX removed
- `src/pages/Login.test.js` - net-new: render smoke test + 2 failure-path toast assertions (3 tests)
- `src/pages/Register.js` - `useToast` import + `addToast` in both catch blocks; `error` state/JSX/password-length validation untouched
- `src/pages/Register.test.js` - net-new: render smoke test, 2 failure-path toast assertions, 1 validation-path regression test (4 tests)

## Decisions Made
- Login.js's `error` state removed entirely — verified display-only (no secondary use, e.g. not referenced by any `disabled` prop), mirrors Plan 11-01's `AccountManager.js` precedent for fully-dead state removal.
- Register.js's `error` state, its 2 `setError("")` resets, and its inline JSX kept untouched — it also serves the synchronous pre-submit password-length check, which is not a catch block and out of ERR-02's scope (same reasoning 11-VERIFICATION.md applied to `AddTransactionPanel.js`'s validation alert).

## Deviations from Plan

None - plan executed exactly as written. Both tasks' acceptance criteria (grep counts for `setError`, `err.message`, `addToast(`, `console.error`, and the deliberately-kept error-state declaration in Register.js) all matched on first pass; no auto-fixes needed.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness

ERR-02 is now fully closed with zero remaining exceptions across `src/components/features` and `src/pages`, matching the user's explicit "full literal standardization, no exceptions" decision in `11-CONTEXT.md`. Phase 11 (ERR-01, ERR-02, ERR-03) is fully and literally complete. Full suite green: 24 test suites / 168 tests (up from 22/161 pre-plan baseline — +2 suites, +7 tests). No blockers for subsequent phases (Phase 12: Firestore rules test suite).

---
*Phase: 11-error-handling-resilience*
*Completed: 2026-07-11*

## Self-Check: PASSED

All claimed files exist on disk and both task commits (`2b8088e`, `e3f9e54`) are present in git history.
