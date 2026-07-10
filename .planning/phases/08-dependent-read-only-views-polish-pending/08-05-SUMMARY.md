---
phase: 08-dependent-read-only-views-polish-pending
plan: 05
subsystem: ui
tags: [react, permissions, access-control, jest, react-testing-library]

requires:
  - phase: 08-dependent-read-only-views-polish-pending
    plan: "08-01"
    provides: "src/lib/permissions.js vocabulary + permissions object on AuthContext's useAuth() value"
  - phase: 08-dependent-read-only-views-polish-pending
    plan: "08-03"
    provides: "src/components/features/AccessRestricted.js and src/components/features/LegacyCheckupBanner.js shared components"
provides:
  - "src/pages/Bills.js — permissions.bills whole-page gate via AccessRestricted (closes direct-URL-navigation Information Disclosure gap)"
  - "src/pages/Portfolio.js — permissions.portfolio whole-page gate via AccessRestricted"
  - "src/pages/Vault.js — LegacyCheckupBanner rendered above the existing tab list, self-guarded, no structural change to tabs"
affects: []

tech-stack:
  added: []
  patterns:
    - "Reused plan 08-03's component-level defense-in-depth gating pattern verbatim on Bills.js/Portfolio.js: {isReadOnly && !permissions.<key>} early-return to <AccessRestricted /> before the main return, reusing the page's own top-level wrapper className"
    - "LegacyCheckupBanner rendered unconditionally at the call site (Vault.js) — it self-guards internally on isReadOnly/staleness/dismissed state, matching how Vault.js already self-guards its Family Access tab"

key-files:
  created:
    - src/pages/Bills.test.js
    - src/pages/Portfolio.test.js
    - src/pages/Vault.test.js
  modified:
    - src/pages/Bills.js
    - src/pages/Portfolio.js
    - src/pages/Vault.js

key-decisions:
  - "No new shared components introduced — Bills.js, Portfolio.js, and Vault.js all reuse the exact AccessRestricted/LegacyCheckupBanner components plan 08-03 built for Dashboard.js, achieving full parity across all 3 gated pages plus both required banner placements"

patterns-established: []

requirements-completed: [D-01, D-03, D-07, D-09]

coverage:
  - id: D1
    description: "Bills.js gates the whole page behind permissions.bills using AccessRestricted; owner and permission-granted dependents see the normal page"
    requirement: D-03
    verification:
      - kind: unit
        ref: "src/pages/Bills.test.js#Bills (3 tests: revoked, granted, owner)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Portfolio.js gates the whole page behind permissions.portfolio using AccessRestricted; owner and permission-granted dependents see the normal page"
    requirement: D-03
    verification:
      - kind: unit
        ref: "src/pages/Portfolio.test.js#Portfolio (3 tests: revoked, granted, owner)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Vault.js renders LegacyCheckupBanner exactly once, positioned above the tab list, with no other structural changes to the existing tabbed layout"
    requirement: "D-07, D-09"
    verification:
      - kind: unit
        ref: "src/pages/Vault.test.js#Vault (1 test: banner precedes tab-list buttons in DOM order)"
        status: pass
    human_judgment: false

duration: 1min
completed: 2026-07-11
status: complete
---

# Phase 08 Plan 05: Bills/Portfolio Access Gating & Vault Legacy Checkup Banner Summary

**Closed the direct-URL-navigation Information Disclosure gap on Bills.js and Portfolio.js using the same AccessRestricted component pattern plan 08-03 built for Dashboard, and completed the Legacy Checkup banner's second required placement by rendering it above Vault.js's tab list.**

## Performance

- **Duration:** ~1 min (per task commit timestamps)
- **Started:** 2026-07-10T23:18:24Z
- **Completed:** 2026-07-10T23:19:19Z
- **Tasks:** 3 completed
- **Files modified:** 6 (3 created, 3 modified)

## Accomplishments
- `Bills.js` now early-returns `<AccessRestricted />` when `isReadOnly && !permissions.bills`, closing the gap where a dependent whose owner revoked Bills access could still see the data by navigating directly to `/bills` even though the nav link was already hidden by plan 08-01
- `Portfolio.js` now early-returns `<AccessRestricted />` when `isReadOnly && !permissions.portfolio`, the same treatment as Bills and Dashboard
- `Vault.js` renders `<LegacyCheckupBanner />` unconditionally between the header block and the tab list — the component self-guards internally on `isReadOnly`/12-month staleness/dismissed state, so no extra conditional wrapper was needed at the call site; the existing tabbed layout (Life Insurance, Legacy Notes, Asset Directory, Family Access) is otherwise unchanged, per D-07
- All 3 gated full pages (Dashboard, Bills, Portfolio) now share identical `AccessRestricted` treatment, and both required Legacy Checkup banner placements (Dashboard, Vault) are complete — no new shared component was introduced by this plan, both were fully reused from plan 08-03

## Task Commits

Each task was committed atomically:

1. **Task 1: Gate Bills.js behind permissions.bills** - `f2dbd20` (feat)
2. **Task 2: Gate Portfolio.js behind permissions.portfolio** - `f7ab9fa` (feat)
3. **Task 3: Render LegacyCheckupBanner in Vault.js** - `7fb2546` (feat)

## Files Created/Modified
- `src/pages/Bills.js` - Added `AccessRestricted` import, extended `useAuth()` destructure with `permissions`, early-return gate before the main return reusing the page's own `max-w-4xl mx-auto` wrapper className
- `src/pages/Bills.test.js` - 3 tests: `permissions.bills=false` renders Access Restricted (not the page heading), `permissions.bills=true` renders normally, `isReadOnly=false` (owner) renders normally regardless of permissions
- `src/pages/Portfolio.js` - Added `AccessRestricted` import, extended `useAuth()` destructure with `permissions`, early-return gate before the main return reusing the page's own `max-w-5xl mx-auto space-y-8 pb-20` wrapper className
- `src/pages/Portfolio.test.js` - 3 tests: same coverage shape as Bills.test.js for the `permissions.portfolio` key
- `src/pages/Vault.js` - Added `LegacyCheckupBanner` import; inserted `<LegacyCheckupBanner />` between the header block and the tab-list block; no other changes
- `src/pages/Vault.test.js` - 1 test: mocks all 4 tab child components plus `LegacyCheckupBanner` as stubs, asserts the banner-mock element precedes the "Life Insurance" tab button in DOM order via `compareDocumentPosition`

## Decisions Made
No new shared components were introduced — this plan intentionally reused `AccessRestricted.js` and `LegacyCheckupBanner.js` verbatim from plan 08-03 exactly as that plan's "Next Phase Readiness" section anticipated. Copy for both AccessRestricted messages follows the exact wording specified in the plan's task actions.

## Deviations from Plan

None - plan executed exactly as written. All file line references (destructure locations, `return (` statement positions, wrapper classNames) matched the plan's description of the pre-existing files.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All 3 gated full pages (Dashboard, Bills, Portfolio) now have consistent `AccessRestricted` component-level gating, closing the direct-URL-navigation Information Disclosure gap (T-08-08) across the whole phase.
- Both Legacy Checkup banner placements required by D-09 (Dashboard, Vault) are complete.
- `CI=true npm test` remains green: 11 test suites, 34 tests passing after this plan's additions.
- This was the last plan in Phase 08 per the phase's plan list (08-01 through 08-05); phase-level wrap-up (STATE.md, ROADMAP.md, REQUIREMENTS.md updates) follows this summary.

---
*Phase: 08-dependent-read-only-views-polish-pending*
*Completed: 2026-07-11*

## Self-Check: PASSED

All 6 created/modified files verified present on disk. All 3 task commit hashes (`f2dbd20`, `f7ab9fa`, `7fb2546`) verified present in `git log`.
