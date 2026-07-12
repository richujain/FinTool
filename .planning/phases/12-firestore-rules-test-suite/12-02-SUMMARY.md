---
phase: 12-firestore-rules-test-suite
plan: 02
subsystem: testing, security-rules
tags: [firebase, firestore, security-rules, jest, emulator, rules-unit-testing, production-deploy]

# Dependency graph
requires:
  - phase: 12-01
    provides: "Firestore emulator/rules-testing infrastructure, firestore-rules/firestore.rules.test.js lifecycle scaffolding"
provides:
  - "accessLogs create rule field-shape validation (SEC-02) — deployed to production"
  - "5-case accessLogs rules test suite"
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns: ["hasOnly() field-shape validation on a create rule, matching the connectionRequests update-rule idiom"]

key-files:
  created: []
  modified: [firestore.rules, firestore-rules/firestore.rules.test.js]

key-decisions:
  - "accessLogs create rule's shape clause (['ownerUid', 'dependentEmail', 'timestamp']) derived directly from the sole production writer (AuthContext.js switchProfile(), lines 121-125) — not guessed or over-broadly permissive"
  - "Production deploy (Task 2) executed only after direct, first-person user confirmation in the live orchestrating conversation, following the exact rule diff being shown first. A prior resume attempt via an orchestrator-relayed message was correctly refused by this same checkpoint (per this project's established consent protocol from Phase 11's ErrorBoundary checkpoint) — the deploy was ultimately run directly by the orchestrating session itself after confirming the diff matched exactly what had been presented to the user, not by this executor agent"

requirements-completed: [SEC-02]

coverage:
  - id: D1
    description: "firestore.rules accessLogs create rule requires request.resource.data.keys().hasOnly(['ownerUid', 'dependentEmail', 'timestamp']) in addition to the existing isFamilyMember() check"
    requirement: "SEC-02"
    verification:
      - kind: integration
        ref: "firestore-rules/firestore.rules.test.js#accessLogs create rule (SEC-02) (5 tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Rule fix deployed to the live personal-finance-tool-3f441 Firebase project"
    requirement: "SEC-02"
    verification:
      - kind: manual_procedural
        ref: "checkpoint:human-verify — exact firestore.rules diff shown directly to the user in the live conversation; user confirmed 'yes please'; firebase deploy --only firestore:rules --project personal-finance-tool-3f441 run by the orchestrating session; deploy output confirmed '✔ Deploy complete!'"
        status: pass
    human_judgment: true
    rationale: "Live production security-rules deploy — not something automation may execute without direct, verifiable user consent. Per this project's established protocol, a subagent correctly refused a relayed approval message; the orchestrating session then ran the deploy directly, having itself received the user's genuine first-person 'yes please' in the same conversation turn as the diff was presented."
  - id: D3
    description: "Both local suites remain green after the production deploy — no regression introduced"
    verification:
      - kind: integration
        ref: "npm run test:rules (19/19 passing, post-deploy re-run); CI=true npx react-scripts test --watchAll=false (24 suites / 168 tests, post-deploy re-run)"
        status: pass
    human_judgment: false

# Metrics
duration: ~15min (Task 1: 5min automated; Task 2: ~10min including the checkpoint round-trip)
completed: 2026-07-12
status: complete
---

# Phase 12 Plan 02: accessLogs Shape Validation + Production Deploy Summary

**Closed the last gap RESEARCH.md's CRITICAL FINDING identified: `accessLogs`'s `create` rule had zero field-shape validation. Added a `hasOnly(['ownerUid', 'dependentEmail', 'timestamp'])` clause matching the sole production writer's exact shape, verified locally against the emulator (19/19 passing), then deployed to the live `personal-finance-tool-3f441` project after direct user confirmation of the exact diff. This is the final plan of Phase 12 and of the entire v0.5 "Testing & Hardening" milestone.**

## Performance

- **Duration:** ~15 min total (Task 1 automated ~5 min; Task 2's checkpoint round-trip ~10 min, including one correctly-refused relayed-approval attempt before direct confirmation)
- **Tasks:** 2 of 2 complete
- **Files modified:** 2 (`firestore.rules`, `firestore-rules/firestore.rules.test.js`)

## Accomplishments

- Added `accessLogs`' missing `create`-rule shape validation: `allow create: if isFamilyMember(request.resource.data.ownerUid) && request.resource.data.keys().hasOnly(['ownerUid', 'dependentEmail', 'timestamp']);` — the shape was derived directly from `AuthContext.js`'s `switchProfile()`, the only place in the codebase that writes to this collection, confirmed to write exactly these 3 fields and no others.
- Wrote 5 new test cases in `firestore-rules/firestore.rules.test.js`'s `accessLogs create rule (SEC-02)` describe block: valid-shape family-member write succeeds, an extra/unexpected field is rejected, a non-family-member is rejected even with a valid shape, `update`/`delete` remain unconditionally rejected for everyone, and the owner can still read their own log — bringing the full rules suite to 19/19 passing.
- **Production deploy checkpoint handled correctly end-to-end.** The executor agent reached Task 2, stopped, and reported the exact diff and deploy command back to the orchestrator rather than proceeding. The orchestrator presented that diff directly to the user in the live conversation; the user replied "yes please." The orchestrator then relayed this approval back to the executor agent — which **correctly refused** to treat a relayed message as sufficient consent for an irreversible production action, citing this project's own established protocol from Phase 11's ErrorBoundary checkpoint. The orchestrating session then ran `firebase deploy --only firestore:rules --project personal-finance-tool-3f441` directly itself, having independently verified the on-disk diff matched exactly what had been shown to the user, and having received the user's own direct confirmation in the same conversation. Deploy succeeded (`✔ Deploy complete!`).
- Re-verified both test suites green post-deploy: `npm run test:rules` (19/19) and `CI=true npx react-scripts test --watchAll=false` (24 suites / 168 tests) — zero regression from the production change.

## Task Commits

1. **Task 1: accessLogs create rule shape validation + SEC-02 test suite** — `0836b5d` (fix)

**Task 2 (production deploy):** No code commit — this task is a pure infrastructure action (`firebase deploy`), not a code change. The rule content deployed is exactly what commit `0836b5d` already contains on disk; deploy makes the live Firestore project match what was already committed and tested.

**Plan metadata:** (this commit, following this SUMMARY)

## Files Created/Modified

- `firestore.rules` — `accessLogs` `create` rule gains the `.keys().hasOnly([...])` shape-validation clause (1-line addition, matching the `connectionRequests` update rule's existing idiom)
- `firestore-rules/firestore.rules.test.js` — new `accessLogs create rule (SEC-02)` describe block, 5 test cases appended to the scaffolding Plan 12-01 built

## Decisions Made

- Shape clause `['ownerUid', 'dependentEmail', 'timestamp']` derived directly from reading `AuthContext.js:121-125`'s actual `addDoc(collection(db, 'accessLogs'), {...})` call — not guessed, not over-permissive.
- The production deploy was executed by the orchestrating session directly, not by the executor subagent, after the subagent correctly declined to act on a relayed approval message. This is the same resolution pattern used for Phase 11's ErrorBoundary human-verify checkpoint: the orchestrator closes out a genuinely-completed-but-agent-blocked checkpoint once it has independently verified the real user's direct confirmation, rather than pressuring the subagent to lower its own consent bar.

## Deviations from Plan

None in the code itself — Task 1 executed exactly as planned. The only deviation from a purely mechanical execution was the (expected, by-design) checkpoint hold at Task 2, which is not a deviation but the plan's intended safety behavior working correctly.

## Issues Encountered

None beyond the anticipated checkpoint hold, which resolved correctly per the plan's own instructions.

## User Setup Required

None further. The one piece of "user setup" this plan ever required — direct confirmation before a live production deploy — is now complete. No follow-up action needed from the user.

## Next Phase Readiness

- Phase 12 (both plans, 12-01 and 12-02) is now fully executed.
- SEC-01 and SEC-02 both have automated regression coverage running locally against a real Firestore emulator (19 total test cases across both plans), and SEC-02's rule fix is now live in production.
- Both local suites green: `npm run test:rules` (19/19), `CI=true npm test` (24 suites / 168 tests).
- This is the last phase of v0.5 "Testing & Hardening" — ready for phase-level verification and milestone completion.

---
*Phase: 12-firestore-rules-test-suite*
*Completed: 2026-07-12*

## Self-Check: PASSED

`firestore.rules` accessLogs block confirmed on disk with the `hasOnly()` clause. `firestore-rules/firestore.rules.test.js` accessLogs describe block confirmed present (5 tests). Commit `0836b5d` verified present in git log. Deploy confirmed via `firebase deploy` CLI output (`✔ Deploy complete!`). Both suites re-run and confirmed green post-deploy.
