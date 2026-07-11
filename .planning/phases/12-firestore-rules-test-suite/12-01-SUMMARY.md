---
phase: 12-firestore-rules-test-suite
plan: 01
subsystem: testing
tags: [firebase, firestore, security-rules, jest, emulator, rules-unit-testing]

# Dependency graph
requires:
  - phase: 08-legacy-wealth-management
    provides: "connectionRequests field-scoped update rule (the v0.4 Elevation-of-Privilege fix this plan regression-tests)"
provides:
  - "First Firestore emulator/rules-testing infrastructure in the project (npm run test:rules)"
  - "9-case connectionRequests field-scoped update rule regression suite (SEC-01), including an empirically-verified dot-notation hasOnly() bypass-attempt test"
  - "4-case baseline isOwner/isFamilyMember sanity suite via the transactions collection"
affects: [12-02-accessLogs-shape-validation]

# Tech tracking
tech-stack:
  added: ["@firebase/rules-unit-testing@5.0.1", "firebase-tools@15.23.0 (devDependency)"]
  patterns: ["standalone Node-environment Jest config separate from CRA's react-scripts test", "RulesTestEnvironment beforeAll/afterEach/afterAll lifecycle", "testEnv.withSecurityRulesDisabled for fixture seeding", "testEnv.authenticatedContext per-role assertions"]

key-files:
  created: [jest.rules.config.js, firestore-rules/firestore.rules.test.js, firestore-rules/jest.setup.js]
  modified: [package.json, package-lock.json, firebase.json, .gitignore]

key-decisions:
  - "Rules test suite lives at firestore-rules/ (repo root, outside src/) so CRA's default roots:['<rootDir>/src'] never discovers it — zero testPathIgnorePatterns needed, confirmed by running CI=true npm test after all 3 tasks (24 suites/168 tests unaffected)"
  - "Pinned firebase-tools as a project devDependency (not left as an implicit global/npx dependency) for reproducibility, per RESEARCH.md's Alternatives Considered recommendation"
  - "jest-environment-node@27.5.1 (bundled with react-scripts@5.0.1) does not forward Node's native fetch/ReadableStream into the sandboxed test global; polyfilled via firestore-rules/jest.setup.js using undici (already resolved transitively in node_modules via firebase-tools) rather than adding a new devDependency"

requirements-completed: [SEC-01]

coverage:
  - id: D1
    description: "npm run test:rules boots the Firestore emulator, runs the rules suite, and passes"
    requirement: "SEC-01"
    verification:
      - kind: integration
        ref: "npm run test:rules (14/14 tests passing)"
        status: pass
    human_judgment: false
  - id: D2
    description: "connectionRequests field-scoped update rule: owner writes permissions, dependent writes status, cross-role writes rejected, extra-key rejected, dot-notation nested-write bypass attempt rejected"
    requirement: "SEC-01"
    verification:
      - kind: integration
        ref: "firestore-rules/firestore.rules.test.js#connectionRequests update rule (SEC-01) (9 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Baseline isOwner/isFamilyMember sanity check on the transactions collection: owner CRUD succeeds, family member read succeeds but write fails, stranger denied entirely"
    verification:
      - kind: integration
        ref: "firestore-rules/firestore.rules.test.js#baseline isOwner/isFamilyMember sanity — transactions collection (4 tests)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Existing CRA test suite (24 suites/168 tests, Phases 9-11) remains fully green — firestore-rules/ placement invisible to react-scripts test"
    verification:
      - kind: integration
        ref: "CI=true npx react-scripts test --watchAll=false (24 suites / 168 tests passed)"
        status: pass
    human_judgment: false

# Metrics
duration: 5min
completed: 2026-07-11
status: complete
---

# Phase 12 Plan 01: Firestore Rules Test Suite Foundation Summary

**First Firestore emulator/`@firebase/rules-unit-testing` infrastructure in the project — 14 passing tests (1 smoke + 9 `connectionRequests` field-scoped write-splitting cases + 4 `isOwner`/`isFamilyMember` baseline cases), run via `npm run test:rules`, fully isolated from the existing 24-suite/168-test CRA/jsdom suite.**

## Performance

- **Duration:** 5 min
- **Started:** 2026-07-11T12:41:54Z
- **Completed:** 2026-07-11T12:47:12Z
- **Tasks:** 3
- **Files modified:** 7 (3 created, 4 modified)

## Accomplishments
- Stood up the project's first Firestore emulator / rules-testing tooling: `@firebase/rules-unit-testing` + `firebase-tools` devDependencies, `firebase.json` `emulators.firestore`/`emulators.ui` blocks, standalone `jest.rules.config.js` (Node environment, scoped `testMatch`), and a new `npm run test:rules` script wrapping `firebase emulators:exec --only firestore "jest --config jest.rules.config.js"`
- Wrote a 9-case regression suite for `connectionRequests`' field-scoped `update` rule (the v0.4 Elevation-of-Privilege fix, SEC-01): owner writes `permissions` (success), 4 cross-role rejection cases, an extra-key rejection, a stranger rejection, and a dot-notation nested-field bypass attempt (`updateDoc(ref, {'permissions.vault': true}})`) — all run against the real emulator, not a mock
- Wrote a 4-case baseline sanity suite for the shared `isOwner`/`isFamilyMember` helper functions via the `transactions` collection, providing regression insurance for the access-control logic shared by all 10 collections in `firestore.rules`
- Confirmed zero regression: `CI=true npx react-scripts test --watchAll=false` still reports 24 suites / 168 tests passing after the new `firestore-rules/` directory and `jest.rules.config.js` were added — the placement-outside-`src/` strategy works exactly as researched, no `testPathIgnorePatterns` needed

## Task Commits

Each task was committed atomically:

1. **Task 1: Emulator/tooling foundation** — `cdb3b47` (feat)
2. **Task 2: connectionRequests field-scoped update rule test suite (SEC-01) + dot-notation bypass test** — `388af3e` (test)
3. **Task 3: Baseline isOwner/isFamilyMember sanity suite — transactions collection** — `b0c2803` (test)

**Plan metadata:** (this commit, following this SUMMARY)

## Files Created/Modified
- `jest.rules.config.js` - Standalone Node-environment Jest config (`rootDir`, `testEnvironment: 'node'`, `testMatch` scoped to `firestore-rules/**/*.test.js`, `testTimeout: 15000`, `setupFiles` pointing at the fetch polyfill)
- `firestore-rules/firestore.rules.test.js` - Full rules test suite: lifecycle boilerplate (`beforeAll`/`afterEach`/`afterAll`), 1 smoke test, 9-case `connectionRequests` update-rule suite, 4-case `transactions` baseline suite
- `firestore-rules/jest.setup.js` - Polyfills `fetch`/`Headers`/`Request`/`Response`/`ReadableStream`/`WritableStream`/`TransformStream` on the Jest sandbox global (see Deviations)
- `package.json` - New `test:rules` script; new `@firebase/rules-unit-testing` + `firebase-tools` devDependencies
- `package-lock.json` - Lockfile update from the new devDependency install
- `firebase.json` - New `emulators.firestore` (port 8080) + `emulators.ui` (port 4000) blocks, existing `firestore` block untouched
- `.gitignore` - Added `firestore-debug.log`/`ui-debug.log` (emulator runtime output)

## Decisions Made
- Pinned `firebase-tools` as a project devDependency rather than relying on the globally-resolvable `npx firebase` (15.23.0) already present in this environment, per RESEARCH.md's reproducibility recommendation
- `firestore-rules/` placed at repo root (not `src/__tests__/`) to achieve CRA/rules mutual exclusion by directory placement alone, with zero Jest ignore-pattern configuration on either side — verified empirically by running the full CRA suite after all 3 tasks
- Every cross-role-rejection test case in the `connectionRequests` suite writes a value genuinely different from the seeded fixture (per RESEARCH.md Pitfall 1 — `diff().affectedKeys()` only reports keys whose value changed) and uses `updateDoc` exclusively (per Pitfall 2), never bare `setDoc`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added `firestore-rules/jest.setup.js` fetch/stream polyfill (not in plan's `files_modified` list)**
- **Found during:** Task 1 (emulator/tooling foundation) — first `npm run test:rules` run
- **Issue:** `@firebase/rules-unit-testing`'s `initializeTestEnvironment` calls `fetch` directly during emulator discovery. `jest-environment-node@27.5.1` (bundled with `react-scripts@5.0.1`, this project's only available Jest binary) creates an isolated VM context that does not forward Node's native `fetch`/`ReadableStream`/`Headers`/`Request`/`Response` globals into the test sandbox, even though the host Node process (v24.18.0) has them natively. This is a version-gap issue between Jest 27 (2022, predates Node global fetch becoming standard) and modern Node — not something RESEARCH.md's code examples anticipated, since they weren't executed against this exact jest-environment-node version.
- **Fix:** Created `firestore-rules/jest.setup.js`, wired via `jest.rules.config.js`'s `setupFiles`, that requires `node:stream/web`'s `ReadableStream`/`WritableStream`/`TransformStream` and `undici`'s `fetch`/`Headers`/`Request`/`Response`, assigning them onto `global`. `undici` was already resolved in `node_modules` as a transitive dependency of the newly-installed `firebase-tools` (no new package install — Rule 3's package-manager-install exclusion does not apply here since no `npm install` of a new package was performed; the fix wires up an already-resolved module).
- **Files modified:** `firestore-rules/jest.setup.js` (new), `jest.rules.config.js` (added `setupFiles` entry)
- **Verification:** `npm run test:rules` passed 1/1 smoke test immediately after the fix; all 14 tests continued passing through Tasks 2 and 3
- **Committed in:** `cdb3b47` (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking-issue fix, no new dependency added)
**Impact on plan:** Necessary for `npm run test:rules` to function at all on this project's exact Jest version; zero scope creep — the fix wires existing resolved modules together, does not change any test assertion or rule-under-test behavior.

## Issues Encountered
- `npm install --save-dev @firebase/rules-unit-testing firebase-tools` surfaced standard npm audit/deprecation noise (33 vulnerabilities across `firebase-tools`' large dependency tree, `uuid@9`/`glob@10` deprecation warnings, `allow-scripts` pending-approval notices for 6 packages with install scripts). All out of scope for this plan (pre-existing transitive dependency posture of `firebase-tools`, not this project's own code) — not auto-fixed, not blocking `npm run test:rules`.

## User Setup Required

None - no external service configuration required. All work in this plan is 100% local/offline: `initializeTestEnvironment` uses a dummy `projectId: 'demo-financeflow-rules-test'`, never the real `personal-finance-tool-3f441` project from `.firebaserc`/`src/lib/firebase.js`. No `firebase deploy` command was run in this plan.

## Next Phase Readiness
- The `firestore-rules/firestore.rules.test.js` lifecycle boilerplate (imports, `beforeAll`/`afterEach`/`afterAll`) is in place and ready for Plan 12-02 to append the `accessLogs` `describe` block without touching this scaffolding again
- Plan 12-02's `accessLogs` shape-validation test will initially fail against the current `firestore.rules` (confirmed unchanged in this plan — no rule edits were made) until Plan 12-02 adds the `hasOnly(['ownerUid', 'dependentEmail', 'timestamp'])` clause, per RESEARCH.md's CRITICAL FINDING
- No blockers. Both `npm run test:rules` (14/14) and `CI=true npm test` (168/168) are green at the close of this plan.

---
*Phase: 12-firestore-rules-test-suite*
*Completed: 2026-07-11*

## Self-Check: PASSED

All created files found on disk (jest.rules.config.js, firestore-rules/firestore.rules.test.js, firestore-rules/jest.setup.js, package.json, firebase.json, this SUMMARY.md). All 3 task commit hashes (cdb3b47, 388af3e, b0c2803) verified present in git log.
