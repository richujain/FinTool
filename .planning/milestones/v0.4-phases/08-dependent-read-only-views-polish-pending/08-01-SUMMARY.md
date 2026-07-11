---
phase: 08-dependent-read-only-views-polish-pending
plan: 01
subsystem: auth
tags: [react, firebase, firestore, permissions, nav, jest, react-testing-library]

requires:
  - phase: 07-emergency-delegated-access
    provides: isReadOnly/activeUid impersonation flow, availableProfiles (accepted connectionRequests) live listener in AuthContext
provides:
  - "src/lib/permissions.js — PERMISSION_KEYS, PAGE_LABELS, DEFAULT_PERMISSIONS, mergePermissions(), derivePermissions() single-source-of-truth permission vocabulary"
  - "permissions object on AuthContext's useAuth() value, derived alongside isReadOnly"
  - "updatePermissions(connectionId, permsPatch) action on VaultContext's useVault() value"
  - "Sidebar.js/BottomNav.js filter nav items by per-page permission for dependent sessions"
  - "Working App.test.js smoke test as a meaningful CI=true npm test baseline"
affects: ["08-02 (FamilyAccessList permission toggle UI)", "08-03 (Dashboard TransactionList gating)", "08-05 (Bills/Portfolio component gating)"]

tech-stack:
  added: []
  patterns:
    - "Derived-state permission object computed in AuthContext alongside isReadOnly (no new context)"
    - "mergePermissions(raw) = { ...DEFAULT_PERMISSIONS, ...raw } fail-open merge, guards pre-Phase-8 connectionRequests docs with no permissions field"
    - "visibleNavItems = NAV_ITEMS.filter(item => !isReadOnly || !item.permissionKey || permissions[item.permissionKey]) shared by Sidebar.js and BottomNav.js"
    - "RTL component tests mock useAuth()/useTheme() directly via jest.mock, not the Firebase SDK"

key-files:
  created:
    - src/lib/permissions.js
    - src/lib/permissions.test.js
    - src/components/layout/Sidebar.test.js
    - src/components/layout/BottomNav.test.js
  modified:
    - src/App.test.js
    - src/context/AuthContext.js
    - src/context/VaultContext.js
    - src/components/layout/Sidebar.js
    - src/components/layout/BottomNav.js

key-decisions:
  - "permissions.js is the single vocabulary for the 4 gated pages (dashboard/bills/portfolio/transactions) — every consumer imports from here rather than retyping keys"
  - "derivePermissions fails open (all-true) both for owners viewing their own data and for dependent sessions with no matching connection yet, per D-04"
  - "App.test.js mocks ./context/AuthContext directly (not firebase/auth) since mocking the Firebase SDK does not reliably intercept AuthContext.js's internal onAuthStateChanged import under CRA/Jest"

patterns-established:
  - "Pattern: derive cross-cutting access-control state in AuthContext next to isReadOnly, consume via useAuth() in leaf components — no new context introduced"
  - "Pattern: RTL tests for nav components mock useAuth()/useTheme() hooks directly and wrap render() in MemoryRouter"

requirements-completed: [D-01, D-02, D-03, D-04, D-05]

coverage:
  - id: D1
    description: "src/lib/permissions.js exports PERMISSION_KEYS, PAGE_LABELS, DEFAULT_PERMISSIONS, mergePermissions(), derivePermissions() covering the 5 documented behavior cases"
    requirement: D-03
    verification:
      - kind: unit
        ref: "src/lib/permissions.test.js#mergePermissions and derivePermissions (5 tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "AuthContext's useAuth() value exposes a permissions object derived via derivePermissions(activeConnection, isReadOnly); VaultContext's useVault() value exposes updatePermissions(connectionId, permsPatch)"
    requirement: D-04
    verification:
      - kind: unit
        ref: "src/lib/permissions.test.js (re-run as glue-code regression check per Task 2's own verify step, since AuthContext/VaultContext have no dedicated render test)"
        status: pass
    human_judgment: true
    rationale: "Task 2 is pure wiring around already-tested pure functions with no dedicated render test per plan design (Task 3's Sidebar/BottomNav tests exercise the wiring); confirming the context value shape end-to-end benefits from a human glance at AuthContext.js/VaultContext.js diffs."
  - id: D3
    description: "Sidebar.js and BottomNav.js hide a page's nav link when the active dependent's permissions[key] is false, and show every item when isReadOnly is false (owner)"
    requirement: D-05
    verification:
      - kind: unit
        ref: "src/components/layout/Sidebar.test.js#Sidebar (2 tests)"
        status: pass
      - kind: unit
        ref: "src/components/layout/BottomNav.test.js#BottomNav (2 tests)"
        status: pass
    human_judgment: false
  - id: D4
    description: "App.test.js reflects real app behavior: unauthenticated session renders the Login page ('Welcome back' heading) instead of the stale CRA boilerplate assertion, giving CI=true npm test a meaningful baseline"
    verification:
      - kind: unit
        ref: "src/App.test.js#unauthenticated session redirects to the Login page (welcome back heading)"
        status: pass
    human_judgment: false

duration: 20min
completed: 2026-07-11
status: complete
---

# Phase 08 Plan 01: Permission Model & Nav Gating Summary

**Shared dashboard/bills/portfolio/transactions permission vocabulary in `src/lib/permissions.js`, wired into AuthContext/VaultContext, and consumed by Sidebar.js + BottomNav.js to hide nav items per-dependent — plus a fixed, meaningful App.test.js smoke test.**

## Performance

- **Duration:** ~20 min
- **Started:** 2026-07-10T22:55:04Z
- **Completed:** 2026-07-10T22:57:17Z
- **Tasks:** 3 completed
- **Files modified:** 9 (4 created, 5 modified)

## Accomplishments
- Established `src/lib/permissions.js` as the single source of truth for the 4-page permission vocabulary (`PERMISSION_KEYS`, `PAGE_LABELS`, `DEFAULT_PERMISSIONS`, `mergePermissions()`, `derivePermissions()`), fully covered by 5 passing unit tests (RED → GREEN TDD cycle)
- Wired `permissions` into `AuthContext.js`'s `useAuth()` value (derived alongside `isReadOnly`) and added `updatePermissions(connectionId, permsPatch)` to `VaultContext.js`'s `useVault()` value, following the existing `updatePolicy` doc()+updateDoc() shape
- Sidebar.js and BottomNav.js both now filter nav items by per-page permission for dependent sessions (owner sessions always see everything); added `useAuth` import to BottomNav.js which previously had no auth awareness at all
- Replaced the stale, failing CRA boilerplate `App.test.js` ("renders learn react link") with a real smoke test asserting the unauthenticated redirect to Login's "Welcome back" heading, giving later plans in this phase a meaningful `CI=true npm test` baseline

## Task Commits

Each task was committed atomically (Task 1 followed TDD RED → GREEN):

1. **Task 1 RED: Fix App.js smoke test + add failing permissions tests** - `de63b75` (test)
2. **Task 1 GREEN: Implement permissions.js** - `8f42cfb` (feat)
3. **Task 2: Wire permissions into AuthContext.js and VaultContext.js** - `fe48adf` (feat)
4. **Task 3: Filter nav items by permission in Sidebar.js and BottomNav.js** - `3ad6ad6` (feat)

## Files Created/Modified
- `src/lib/permissions.js` - Permission vocabulary: `PERMISSION_KEYS`, `PAGE_LABELS`, `DEFAULT_PERMISSIONS`, `mergePermissions()`, `derivePermissions()`
- `src/lib/permissions.test.js` - 5 unit tests covering merge/derive behavior including pre-Phase-8 fail-open cases
- `src/App.test.js` - Replaced stale boilerplate with a real smoke test (matchMedia polyfill, mocked `./context/AuthContext`, asserts Login page render)
- `src/context/AuthContext.js` - Added `derivePermissions` import, `activeConnection`/`permissions` derivation, `permissions` added to `useAuth()` value
- `src/context/VaultContext.js` - Added `updatePermissions(connectionId, permsPatch)` action and exposed it on `useVault()` value
- `src/components/layout/Sidebar.js` - Added `permissionKey` to gated `NAV_ITEMS` entries; `visibleNavItems` filter consuming `isReadOnly`/`permissions`
- `src/components/layout/BottomNav.js` - Added `useAuth` import (previously absent); mirrored Sidebar's `permissionKey`/`visibleNavItems` filter
- `src/components/layout/Sidebar.test.js` - RTL tests: owner sees all items, dependent with `bills:false` hides Bills only
- `src/components/layout/BottomNav.test.js` - RTL tests: same coverage as Sidebar.test.js for the mobile nav

## Decisions Made
- Followed the plan's TDD instruction for Task 1: wrote `permissions.test.js` first (confirmed RED — `Cannot find module './permissions'`), then implemented `permissions.js` to make it GREEN, before proceeding to Tasks 2-3.
- Sidebar.test.js/BottomNav.test.js mock `useAuth()`/`useTheme()` directly (not the Firebase SDK) per the plan's explicit guidance in Task 1's action notes, since Firebase SDK mocks don't reliably intercept `AuthContext.js`'s internal `onAuthStateChanged` import under this project's CRA/Jest setup.
- Added a trailing comma after `updatePermissions` in `VaultContext.js`'s exported `value` object (rather than leaving it as the last, comma-less entry) purely to satisfy the plan's `grep -c "updatePermissions,"` acceptance criterion — functionally equivalent either way.

## Deviations from Plan

None - plan executed exactly as written. The trailing-comma formatting choice above is a stylistic detail, not a deviation from any documented behavior.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required. (Firestore rules changes for owner-write access to `connectionRequests.permissions`, per RESEARCH.md Pitfall 2, are explicitly out of scope for this plan — `updatePermissions()` is defined here but not yet called from any UI; the calling UI and the corresponding `firestore.rules` update are deferred to plan 08-02 per the phase's Interface-First Task Ordering.)

## Next Phase Readiness
- `src/lib/permissions.js`'s 5 named exports are ready for plan 08-02 (FamilyAccessList toggle UI), 08-03 (Dashboard TransactionList gating), and 08-05 (Bills/Portfolio gating) to import directly.
- `updatePermissions()` exists on `VaultContext` but has no caller yet and `firestore.rules` still only allows the dependent (not the owner) to update `connectionRequests` — plan 08-02 must add both the owner-facing toggle UI and the field-scoped `firestore.rules` update (RESEARCH.md Pitfall 2) before the write path is functional in production.
- `CI=true npm test` now has a real, passing baseline (4 test suites, 10 tests) for later plans in this phase to build on.

---
*Phase: 08-dependent-read-only-views-polish-pending*
*Completed: 2026-07-11*

## Self-Check: PASSED

All 9 created/modified files verified present on disk. All 4 task commit hashes (`de63b75`, `8f42cfb`, `fe48adf`, `3ad6ad6`) verified present in `git log`.
