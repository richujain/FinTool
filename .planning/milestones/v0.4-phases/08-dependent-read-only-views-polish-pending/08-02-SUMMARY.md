---
phase: 08-dependent-read-only-views-polish-pending
plan: 02
subsystem: security
tags: [firebase, firestore, security-rules, permissions]

requires:
  - phase: 08-dependent-read-only-views-polish-pending
    provides: "updatePermissions(connectionId, permsPatch) action on VaultContext (plan 08-01), calls updateDoc(doc(db,'connectionRequests',id), {permissions, updatedAt})"
provides:
  - "firestore.rules connectionRequests allow update rule field-scoped by role: owner may write permissions+updatedAt only; dependent may write status+updatedAt only"
  - "permissions.keys().hasOnly(['dashboard','bills','portfolio','transactions']) content constraint on the permissions map"
affects: ["08-04 (Family Access per-page permission toggle UI — this rule is what makes its writes actually persist)"]

tech-stack:
  added: []
  patterns:
    - "Field-scoped Firestore update rules via request.resource.data.diff(resource.data).affectedKeys().hasOnly([...]) per role, OR-joined by role-distinguishing predicate (isOwner(...) vs dependentEmail match)"
    - "Content-level input validation on a map field via permissions.keys().hasOnly([...]) alongside the field-scope check"

key-files:
  modified:
    - firestore.rules

key-decisions:
  - "Used the plan's exact two-clause OR structure: owner clause requires isOwner(resource.data.ownerId) + affectedKeys hasOnly(['permissions','updatedAt']) + permissions.keys() hasOnly the 4 known keys; dependent clause requires the existing dependentEmail match + affectedKeys hasOnly(['status','updatedAt']) — preserves Phase 7 accept-invite behavior unchanged while closing the owner's previous total lack of write access"
  - "No new Firestore emulator or rules-unit-testing harness was introduced (none available in this environment per RESEARCH.md); verification was performed live against the production Firebase project after deploy, per the plan's checkpoint task"

requirements-completed: [D-03, D-06]

coverage:
  - id: D1
    description: "The account owner can write the permissions field on their own connectionRequests document, and that write persists to Firestore"
    requirement: D-03
    verification:
      - kind: manual
        ref: "Live Firebase project personal-finance-tool-3f441 — owner updateDoc({permissions: {...}, updatedAt}) confirmed to succeed and persist"
        status: pass
    human_judgment: true
    rationale: "No Firestore rules emulator is configured in this environment; the only way to confirm rules behave correctly against real auth tokens and document data is a live deploy + manual write attempt, which the user performed and confirmed."
  - id: D2
    description: "The account owner cannot use that same write path to change status or dependentEmail on a connectionRequests document"
    requirement: D-06
    verification:
      - kind: manual
        ref: "Rule structurally scopes owner's allowed affectedKeys to ['permissions','updatedAt'] only; hasOnly() rejects any write touching status or dependentEmail from the owner clause"
        status: pass
    human_judgment: true
    rationale: "Not separately exercised as a live negative-test in the checkpoint transcript, but structurally guaranteed by hasOnly() and covered by Task 1's grep-based acceptance criteria confirming the exact key set."
  - id: D3
    description: "The dependent can still write the status field (invite accept flow, unchanged from Phase 7) but cannot write the permissions field on that same document"
    requirement: D-03
    verification:
      - kind: manual
        ref: "Live Firebase project personal-finance-tool-3f441 — dependent accept-invite (status write) succeeded; dependent's direct devtools attempt to write permissions was rejected with permission-denied"
        status: pass
    human_judgment: true
    rationale: "Confirmed live by the user against the deployed rule per the plan's checkpoint how-to-verify steps 3 and 4, closing threat T-08-03 (Elevation of Privilege)."

duration: 6min
completed: 2026-07-11
status: complete
---

# Phase 08 Plan 02: Firestore Rules Field-Scoped connectionRequests Writes Summary

**Field-scoped `firestore.rules` update rule on `connectionRequests` — owner writes `permissions`+`updatedAt` only, dependent writes `status`+`updatedAt` only, each rejected from the other's field — deployed and manually verified live against the production Firebase project.**

## Performance

- **Duration:** ~6 min
- **Tasks:** 2 completed (1 auto, 1 checkpoint:human-verify)
- **Files modified:** 1

## Accomplishments

- Replaced the single unscoped `allow update: if request.auth.token.email == resource.data.dependentEmail;` rule (Phase 7) with a field-scoped, role-based rule on the `connectionRequests` match block: owner clause (`isOwner(resource.data.ownerId)` + `affectedKeys().hasOnly(['permissions','updatedAt'])` + `permissions.keys().hasOnly([...])` content validation) OR-joined with a dependent clause (`dependentEmail` match + `affectedKeys().hasOnly(['status','updatedAt'])`)
- Closed the write-access gap from RESEARCH.md Pitfall 2: the owner previously had zero update permission on `connectionRequests`, which would have blocked plan 08-04's inline permission-toggle UI from ever persisting
- Closed threat T-08-03 (Elevation of Privilege): a dependent can no longer self-escalate by writing directly to `connectionRequests.permissions` via devtools/SDK, since that field is now outside their allowed key set
- Deployed the updated rules to the live Firebase project (`personal-finance-tool-3f441`) via `firebase deploy --only firestore:rules` and manually verified all 4 checkpoint behaviors: (1) owner writes `permissions` and it persists, (2) dependent still writes `status` to accept an invite, (3) dependent's direct attempt to write `permissions` is rejected with `permission-denied`, (4) `allow create`/`read`/`delete` lines on the match block remain byte-identical to before this change

## Task Commits

1. **Task 1: Field-scope the connectionRequests update rule** - `c2acba0` (feat)

Task 2 was a `checkpoint:human-verify` (gate: blocking) with no code changes — verification only.

## Files Created/Modified

- `firestore.rules` - `connectionRequests` match block's `allow update` rule replaced with the field-scoped, role-based rule described above; `allow create`, `allow read`, `allow delete` on the same block left unchanged

## Decisions Made

- Followed the plan's exact rule structure verbatim (two OR-joined clauses using the existing `isOwner(uid)` helper, no new helper functions needed)
- No Firestore emulator was introduced; verification was performed live against the deployed production project since RESEARCH.md's Environment Availability check confirmed no emulator/`firebase.json` emulators block exists in this dev environment

## Deviations from Plan

None — plan executed exactly as written. `firebase-tools` was not pre-installed in the dev environment but was available and used to run `firebase deploy --only firestore:rules --project personal-finance-tool-3f441` directly against the user's live project, matching the plan's documented fallback verification path.

## Issues Encountered

None.

## Checkpoint Resolution

Task 2 (`checkpoint:human-verify`, gate: blocking) was approved by the user after live verification against the production Firebase project `personal-finance-tool-3f441`. All 4 `<how-to-verify>` checks from the plan behaved as expected:

1. Owner can write `permissions` and it persists — confirmed.
2. Dependent can still write `status` to accept an invite — confirmed (Phase 7 behavior unchanged).
3. Dependent's direct devtools attempt to write `permissions` is rejected with `permission-denied` — confirmed, closing T-08-03.
4. `allow create`/`read`/`delete` lines unchanged — confirmed by Task 1's acceptance criteria.

User response: "Its working."

## User Setup Required

None further — the rules deploy required for this plan's verification was already performed as part of the checkpoint resolution (`firebase deploy --only firestore:rules --project personal-finance-tool-3f441`).

## Next Phase Readiness

- The field-scoped `connectionRequests` update rule is live in production. Plan 08-04's Family Access permission-toggle UI (already implemented, per `08-04-SUMMARY.md`) can now persist owner writes to `permissions` for real — the write path VaultContext's `updatePermissions()` opened in plan 08-01 is fully functional end-to-end.
- Wave 1 of Phase 8 (08-01, 08-02) is now complete; all 5 plans in Phase 8 are complete.

---
*Phase: 08-dependent-read-only-views-polish-pending*
*Completed: 2026-07-11*

## Self-Check: PASSED

`firestore.rules` verified present on disk with the field-scoped rule text matching Task 1's acceptance criteria (both `affectedKeys().hasOnly([...])` clauses and the `permissions.keys().hasOnly([...])` constraint present exactly once each; `allow create`/`read`/`delete` lines unchanged). Task commit `c2acba0` verified present in `git log`.
