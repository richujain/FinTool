---
phase: 08-dependent-read-only-views-polish-pending
plan: 03
subsystem: ui
tags: [react, firebase, firestore, permissions, access-control, jest, react-testing-library, date-fns]

requires:
  - phase: 08-dependent-read-only-views-polish-pending
    plan: "08-01"
    provides: "src/lib/permissions.js vocabulary + permissions object on AuthContext's useAuth() value"
provides:
  - "src/components/features/AccessRestricted.js — reusable dashed-card Access Restricted component (Lock icon + heading + default-or-custom message), used wherever a page/section is permission-gated"
  - "src/components/features/LegacyCheckupBanner.js — getLatestVaultUpdate(policies, legacyNotes) pure helper + self-guarding banner component (checks isReadOnly/staleness/dismissed internally)"
  - "src/pages/Dashboard.js — whole-page permissions.dashboard gate (early-return to AccessRestricted inside AppLayout), TransactionList-section permissions.transactions gate, LegacyCheckupBanner render"
  - "src/App.js — /dashboard route now wraps its element tree in VaultProvider (matches /vault and /settings nesting), so any Dashboard child can call useVault() without crashing"
affects: ["08-05 (Bills/Portfolio component gating reuses AccessRestricted.js; Vault.js task reuses LegacyCheckupBanner.js)"]

tech-stack:
  added: []
  patterns:
    - "Component-level defense-in-depth gating: {isReadOnly && !permissions.<key>} early-return to <AccessRestricted /> closes the direct-URL-navigation gap left open by nav-hiding alone (RESEARCH.md Pitfall 3 / Open Question 2)"
    - "Self-guarding banner component: LegacyCheckupBanner reads useAuth()/useVault() internally and returns null when not applicable, rather than requiring the call site to wrap it in a conditional (matches Vault.js's existing tab-gating idiom)"
    - "Session-only dismiss via local useState, no Firestore write — confirmed by a negative grep on updateDoc/setDoc/addDoc in the banner file"

key-files:
  created:
    - src/components/features/AccessRestricted.js
    - src/components/features/AccessRestricted.test.js
    - src/components/features/LegacyCheckupBanner.js
    - src/components/features/LegacyCheckupBanner.test.js
    - src/pages/Dashboard.test.js
  modified:
    - src/App.js
    - src/pages/Dashboard.js

key-decisions:
  - "AccessRestricted.js and LegacyCheckupBanner.js are both new shared components (not Dashboard-only), explicitly built for reuse by plan 08-05's Bills/Portfolio gating and Vault.js's banner placement"
  - "Legacy Checkup dismiss is local component state only (no Firestore write, no persistence) — a page refresh or new session shows the banner again, per CONTEXT.md's Open Question 1 resolution to keep this a lightweight, non-persistent nudge"
  - "Whole-page Dashboard gate re-wraps the AccessRestricted state in <AppLayout> so the sidebar/bottom-nav chrome stays visible even when the page content itself is restricted, rather than rendering a bare unstyled page"

requirements-completed: [D-01, D-03, D-08, D-09, D-10]

coverage:
  - id: D1
    description: "AccessRestricted.js renders the Lock icon + heading + default-or-custom message"
    requirement: D-01
    verification:
      - kind: unit
        ref: "src/components/features/AccessRestricted.test.js#AccessRestricted (2 tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "App.js's /dashboard route now wraps its element tree in VaultProvider, matching /vault and /settings nesting, so LegacyCheckupBanner's useVault() call does not crash on Dashboard"
    verification:
      - kind: other
        ref: "manual grep confirmation: VaultProvider present as opening+closing tag within the /dashboard Route block in src/App.js (the plan's own awk verify command does not scope correctly since routes close with `/>` not a bare `)`; visual confirmation of the route block substituted)"
        status: pass
    human_judgment: true
    rationale: "The plan-provided awk verify command has a boundary-matching bug (looks for a line that is only ')', but this codebase's JSX routes close with '/>'), so it cannot mechanically confirm scope. Verified manually by reading the file region; a human glance at src/App.js's /dashboard Route block is the safest confirmation."
  - id: D3
    description: "LegacyCheckupBanner.js: getLatestVaultUpdate() pure helper + self-guarding banner covering all 8 documented behavior cases (null/max/skip-missing computation; staleness/isReadOnly/dismissed/no-data render guards; session-only dismiss)"
    requirement: "D-08, D-09, D-10"
    verification:
      - kind: unit
        ref: "src/components/features/LegacyCheckupBanner.test.js (8 tests)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Dashboard.js gates at the whole-page level (permissions.dashboard) and section level (permissions.transactions), and renders LegacyCheckupBanner exactly once"
    requirement: "D-01, D-03"
    verification:
      - kind: unit
        ref: "src/pages/Dashboard.test.js#Dashboard (3 tests: full access, dashboard-revoked, transactions-only-revoked)"
        status: pass
    human_judgment: false

duration: 3min
completed: 2026-07-11
status: complete
---

# Phase 08 Plan 03: Legacy Checkup Banner & Dashboard Access Gating Summary

**Component-level Access Restricted gating on Dashboard.js (whole-page + TransactionList section) closes the direct-URL-navigation gap, plus a self-guarding, session-dismissible Legacy Checkup banner reused from the Upcoming Bills card idiom.**

## Performance

- **Duration:** ~3 min (per task commit timestamps)
- **Started:** 2026-07-10T23:04:37Z
- **Completed:** 2026-07-10T23:07:13Z
- **Tasks:** 3 completed
- **Files modified:** 7 (5 created, 2 modified)

## Accomplishments
- Built `AccessRestricted.js`, a reusable dashed-card component (Lock icon + "Access Restricted" heading + default-or-custom body message) exactly matching 08-UI-SPEC.md Component Specifications #3, covered by 2 passing tests
- Fixed a real routing gap in `App.js`: the `/dashboard` route did not wrap its element tree in `VaultProvider` (unlike `/vault` and `/settings`), which would have crashed `LegacyCheckupBanner`'s `useVault()` call once wired into Dashboard
- Built `LegacyCheckupBanner.js` via strict TDD (RED commit confirmed `Cannot find module`, then GREEN): exports the pure `getLatestVaultUpdate(policies, legacyNotes)` helper (max `updatedAt` across combined arrays, `.toDate()`-guarded, null-safe) and a self-guarding banner component that checks `isReadOnly`/12-month staleness/local dismissed state internally — all 8 documented behavior cases pass, and a negative grep confirms zero Firestore write calls in the dismiss path
- Wired both new components into `Dashboard.js`: a whole-page early-return gate (`isReadOnly && !permissions.dashboard` → `AccessRestricted` inside `AppLayout`, so nav chrome stays visible), a section-level gate on `TransactionList` (`permissions.transactions`), and `LegacyCheckupBanner` inserted into the existing banner stack — 3 Dashboard.test.js cases cover owner-full-access, dashboard-revoked, and transactions-only-revoked

## Task Commits

Each task was committed atomically (Task 2 followed TDD RED → GREEN):

1. **Task 1: Create AccessRestricted.js + wrap /dashboard route in VaultProvider** - `78b87bb` (feat)
2. **Task 2 RED: Add failing test for LegacyCheckupBanner** - `8c0fc6b` (test)
3. **Task 2 GREEN: Implement LegacyCheckupBanner.js** - `d4a6eca` (feat)
4. **Task 3: Wire whole-page + section gating and banner into Dashboard.js** - `b162092` (feat)

_Note: Task 2 is TDD — RED and GREEN are separate commits per the TDD execution flow._

## Files Created/Modified
- `src/components/features/AccessRestricted.js` - New: dashed-card "Access Restricted" component, `{ message }` prop with fallback copy
- `src/components/features/AccessRestricted.test.js` - 2 tests: default message, custom message
- `src/components/features/LegacyCheckupBanner.js` - New: `getLatestVaultUpdate()` named export + self-guarding default-export banner component with session-only dismiss
- `src/components/features/LegacyCheckupBanner.test.js` - 8 tests: 3 for `getLatestVaultUpdate`, 5 for banner render/guard/dismiss behavior
- `src/pages/Dashboard.js` - Extended `useAuth()` destructure to include `permissions`; added whole-page gate before `return (`; inserted `<LegacyCheckupBanner />` into banner stack; replaced bare `TransactionList` render with a `permissions.transactions`-gated conditional
- `src/pages/Dashboard.test.js` - 3 tests covering the three permission-gating scenarios described above, with all Dashboard child components/contexts mocked as stubs to isolate gating logic
- `src/App.js` - `/dashboard` route element tree now wraps `<VaultProvider>` around `<PageWrapper><Dashboard /></PageWrapper>`, matching the `/vault`/`/settings` nesting order

## Decisions Made
- Followed the plan's TDD instruction for Task 2: wrote `LegacyCheckupBanner.test.js` first (confirmed RED — `Cannot find module './LegacyCheckupBanner'`), then implemented the component to make it GREEN, before moving to Task 3.
- Kept `AccessRestricted`/`LegacyCheckupBanner` as standalone shared components (not inlined in Dashboard.js) per the plan's explicit intent that plan 08-05 will reuse both for Bills/Portfolio gating and Vault.js's banner placement.
- Mocked `ThemeContext`'s `useTheme()` directly in `Dashboard.test.js` (in addition to the plan-specified mock list) because `Dashboard.js` renders inside `<AppLayout>`, which renders the real `Sidebar`/`BottomNav` components — both call `useTheme()`, and without a mock the test would need a `window.matchMedia` polyfill instead. This is the same approach already used in the codebase's own `Sidebar.test.js`/`BottomNav.test.js`.

## Deviations from Plan

None - plan executed exactly as written. One clarifying note: the plan's Task 1 `<verify>` automated command (`awk '/path="\/dashboard"/,/^        \)$/' src/App.js | grep -c "VaultProvider"`) does not scope correctly to just the `/dashboard` route block, because this codebase's JSX `<Route>` elements close with `/>` rather than a bare `)` on its own line — the awk range never closes and the command prints the rest of the file. This is a bug in the plan's own verification script, not in the implementation. The underlying acceptance criterion ("the /dashboard route block ... contains VaultProvider as both an opening and closing tag") was confirmed by manually reading the `/dashboard` Route block in `src/App.js`, which does contain a matched opening and closing `<VaultProvider>` tag.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `AccessRestricted.js` and `LegacyCheckupBanner.js` are both ready for plan 08-05 to import directly (`AccessRestricted` for Bills.js/Portfolio.js component-level gating; `LegacyCheckupBanner` for Vault.js's top-of-page placement per D-09 — it self-guards internally, so the call site just needs to render `<LegacyCheckupBanner />` with no extra wrapper).
- `App.js`'s `/dashboard` route now provides `VaultContext` — any future Dashboard child that needs `useVault()` will work without further routing changes.
- `CI=true npm test` remains green: 7 test suites, 23 tests passing after this plan's additions.

---
*Phase: 08-dependent-read-only-views-polish-pending*
*Completed: 2026-07-11*

## Self-Check: PASSED

All 7 created/modified source/test files verified present on disk. All 4 task commit hashes (`78b87bb`, `8c0fc6b`, `d4a6eca`, `b162092`) verified present in `git log`.
