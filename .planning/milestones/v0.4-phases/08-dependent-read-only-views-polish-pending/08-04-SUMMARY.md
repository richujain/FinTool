---
phase: 08-dependent-read-only-views-polish-pending
plan: 04
subsystem: ui
tags: [react, framer-motion, firestore, permissions, jest, react-testing-library]

requires:
  - phase: 08-dependent-read-only-views-polish-pending plan 01
    provides: "src/lib/permissions.js (PERMISSION_KEYS/PAGE_LABELS/mergePermissions), VaultContext.updatePermissions(connectionId, permsPatch) action (previously uncalled)"
provides:
  - "FamilyAccessList.js expandable per-member permission panel: chevron disclosure (owner-only, accepted members only) revealing 4 Switch toggle rows (Dashboard/Bills/Portfolio/Transactions)"
  - "First caller of VaultContext.updatePermissions — auto-save on flip, no separate Save button"
  - "Error toast surfacing for failed permission writes via ToastContext"
affects: ["08-02 (firestore.rules field-scoped update rule that constrains this write server-side)"]

tech-stack:
  added: []
  patterns:
    - "AnimatePresence/motion.div height-animation idiom (initial/animate/exit height+opacity) reused from TransactionList.js for the expand/collapse panel"
    - "mergePermissions(member.permissions) used as both the Switch checked-prop source and the write-patch spread base, guaranteeing legacy connections (no permissions field) default all-on (D-04) and writes never drop unrelated keys"

key-files:
  created:
    - src/components/features/Vault/FamilyAccessList.test.js
  modified:
    - src/components/features/Vault/FamilyAccessList.js

key-decisions:
  - "Combined Task 1 (chevron disclosure) and Task 2 (toggle rows + writes + tests) into a single commit — both tasks edit the exact same render tree/JSX block in FamilyAccessList.js, and the plan's own Task 1 verify note explicitly defers testing to Task 2's test file, so splitting into two commits would produce an intermediate commit with an unused chevron control and no way to verify it in isolation"
  - "No toast on successful write, matching the plan's explicit auto-save/no-Save-button contract — only failures surface a toast"

patterns-established:
  - "Pattern: owner-facing per-dependent settings live inline in the existing list row (expand-in-place), not a separate modal/screen — reusable for any future per-connection settings"

requirements-completed: [D-03, D-06]

coverage:
  - id: D1
    description: "Owner can expand an accepted dependent's row via a chevron button to reveal exactly 4 labeled toggle rows (Dashboard/Bills/Portfolio/Transactions); chevron is hidden for pending invites and for isReadOnly (dependent) sessions"
    requirement: D-06
    verification:
      - kind: unit
        ref: "src/components/features/Vault/FamilyAccessList.test.js#clicking the chevron reveals exactly 4 rows labeled Dashboard/Bills/Portfolio/Transactions"
        status: pass
    human_judgment: false
  - id: D2
    description: "A dependent connection with no stored permissions field (created before this phase) renders all 4 toggles checked by default (D-04 fail-open via mergePermissions)"
    requirement: D-03
    verification:
      - kind: unit
        ref: "src/components/features/Vault/FamilyAccessList.test.js#when member.permissions is undefined, all 4 switches render checked (D-04 default)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Flipping a toggle immediately persists via updatePermissions(member.id, mergedPatch) with the flipped key updated and the other 3 keys preserved unchanged — no Save button"
    requirement: D-06
    verification:
      - kind: unit
        ref: "src/components/features/Vault/FamilyAccessList.test.js#toggling one switch calls updatePermissions with the member id and a patch containing the flipped boolean plus the other 3 keys unchanged"
        status: pass
    human_judgment: false
  - id: D4
    description: "A failed updatePermissions write surfaces an error toast via ToastContext.addToast rather than failing silently"
    requirement: D-06
    verification:
      - kind: unit
        ref: "src/components/features/Vault/FamilyAccessList.test.js#when updatePermissions rejects, addToast is called with an error message"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-07-11
status: complete
---

# Phase 08 Plan 04: Family Access Per-Page Permission Toggles Summary

**Expandable chevron disclosure in FamilyAccessList.js revealing 4 auto-save Switch toggles (Dashboard/Bills/Portfolio/Transactions) per accepted dependent, wired as the first real caller of VaultContext.updatePermissions with error-toast handling on write failure.**

## Performance

- **Duration:** ~12 min
- **Started:** 2026-07-10T23:02:00Z
- **Completed:** 2026-07-10T23:14:00Z
- **Tasks:** 2 completed (combined into one commit — see Decisions Made)
- **Files modified:** 2 (1 created, 1 modified)

## Accomplishments
- `FamilyAccessList.js` member card now shows a chevron disclosure button (owner-only, accepted members only, per D-06/UI-SPEC) next to the existing Trash2 remove button
- Expanding a row reveals an `AnimatePresence`/`motion.div` height-animated panel with 4 `Switch` toggle rows for Dashboard/Bills/Portfolio/Transactions, each showing a "Hidden from {email}'s menu" helper line when off
- Toggling a switch calls `updatePermissions(member.id, { ...mergePermissions(member.permissions), [key]: Boolean(checked) })` — this is the first UI caller of the `updatePermissions` action added (but unused) in plan 08-01
- Failed writes catch the rejection and call `addToast({ message: "Couldn't update access — please try again." })`; successful writes are silent (auto-save, no Save button)
- `mergePermissions()` (from `src/lib/permissions.js`, plan 08-01) is used both for the `checked` prop and as the write patch's spread base, guaranteeing D-04 fail-open behavior for legacy connections with no stored `permissions` field
- Added `FamilyAccessList.test.js` with 4 RTL tests covering all 4 acceptance scenarios from the plan, all passing

## Task Commits

Task 1 (chevron disclosure) and Task 2 (toggle rows + writes + tests) were committed together in a single commit, since both edit the same JSX block in the same file and Task 1's own `<verify>` note in the plan explicitly defers its testing to Task 2's test suite:

1. **Task 1 + Task 2: Expandable disclosure + per-page permission toggles, wired to updatePermissions, with tests** - `a70a951` (feat)

**Plan metadata:** (this commit, see below)

## Files Created/Modified
- `src/components/features/Vault/FamilyAccessList.js` - Added `expandedId` state, chevron disclosure button (`ChevronDown`/`ChevronUp`), `AnimatePresence`/`motion.div` expand panel with 4 `PERMISSION_KEYS`-driven `Switch` toggle rows wired to `updatePermissions`, and `useToast()` error handling
- `src/components/features/Vault/FamilyAccessList.test.js` - 4 RTL tests: chevron reveals 4 labeled rows; undefined `permissions` defaults all-checked (D-04); toggle calls `updatePermissions` with correctly merged patch; rejected write triggers `addToast`

## Decisions Made
- Combined Task 1 and Task 2 into a single commit rather than two atomic commits — both tasks modify the exact same `Card`/`CardContent` render block in `FamilyAccessList.js`, and the plan's own Task 1 `<verify>` field states "MISSING — this task's rendering is exercised together with Task 2's FamilyAccessList.test.js, since both tasks modify the same render tree and are most meaningfully tested as one component." Splitting the edits would have produced an intermediate commit with a chevron button controlling an empty panel and no test coverage to verify it — the plan itself anticipated this coupling.
- No toast shown on a successful permission write, only on failure — matches the plan's explicit "auto-save on flip, no separate Save button" contract in the frontmatter `must_haves`.

## Deviations from Plan

None - plan executed exactly as written. Task combination into one commit (see Decisions Made) is a mechanical consequence of the plan's own stated test coupling, not a scope or behavior deviation.

## Issues Encountered
None. All 4 acceptance criteria greps and both grep-based/test-based verification steps passed on first run. Ran the full `CI=true npx react-scripts test --watchAll=false` suite afterward (8 suites, 27 tests) to confirm no regressions in Sidebar/BottomNav/Dashboard/LegacyCheckupBanner/AccessRestricted/permissions tests from plans 08-01/08-03.

## User Setup Required
None - no external service configuration required. The Firestore field-scoped `update` rule permitting the owner to write `connectionRequests.permissions` was already delivered in plan 08-02 (per 08-01-SUMMARY.md's "Next Phase Readiness" note); this plan only adds the UI caller.

## Next Phase Readiness
- The owner-facing write path for D-03/D-06 is now fully wired end-to-end: UI toggle → `VaultContext.updatePermissions` → Firestore `connectionRequests.permissions` field, constrained server-side by plan 08-02's rule.
- No known blockers for any later plan in this phase; `updatePermissions` now has both a caller (this plan) and a server-side rule (08-02), closing out the last piece of the permission-model chain started in 08-01.

---
*Phase: 08-dependent-read-only-views-polish-pending*
*Completed: 2026-07-11*

## Self-Check: PASSED
