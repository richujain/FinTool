# Phase 12: Firestore Rules Test Suite - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-11
**Phase:** 12-firestore-rules-test-suite
**Mode:** `--auto` (fully autonomous, no user interaction)
**Areas discussed:** Rules test coverage breadth, test runner integration, file location/naming.

---

## Coverage breadth

| Option | Description | Selected |
|--------|-------------|----------|
| Exactly the 3 locked success criteria | Emulator suite runs+passes, connectionRequests split-write regression, accessLogs field-shape rejection | Partial — base |
| + baseline shared-helper sanity check | Also test isOwner/isFamilyMember via one representative collection (transactions) | ✓ (recommended, selected) |
| Exhaustive per-collection coverage | Test all 10 collections independently | Not selected — disproportionate to phase scope, deferred |

**Rationale:** The 3 success criteria are locked by ROADMAP.md. Adding one baseline helper-function test provides cheap regression insurance (every collection depends on the same 2 helpers) without expanding scope into exhaustive per-collection testing, which was explicitly deferred.

## Test runner integration

| Option | Description | Selected |
|--------|-------------|----------|
| Fold into existing `npm test` (react-scripts/jsdom) | Single test command | Not selected — technically impossible, jsdom can't reach a Firestore emulator |
| Separate standalone Jest suite + `npm run test:rules` | New script, `firebase emulators:exec` wrapper, own Jest config | ✓ (recommended, selected) |

**Rationale:** `@firebase/rules-unit-testing` requires a real (emulated) Firestore instance and Node-only APIs incompatible with CRA's jsdom test environment. Keeping it separate also avoids requiring a running emulator for every `npm test` invocation.

## File location and naming

**[auto] Decision:** `src/__tests__/firestore.rules.test.js` or a root-level `firestore-rules/` directory — exact path left to the planner, with the constraint that it must not be picked up by `react-scripts test`'s default run.

## Claude's Discretion

- Exact rules-test file path and standalone Jest config location.
- firebase-tools emulator binary source (bundled vs. devDependency).
- Exact `assertSucceeds`/`assertFails` assertion patterns.
- CI wiring — deferred, no CI pipeline exists yet.

## Deferred Ideas

- Exhaustive per-collection rules coverage beyond SEC-01/SEC-02's named collections plus one baseline.
- Wiring `npm run test:rules` into a CI pipeline.
