# Phase 12: Firestore Rules Test Suite - Context

**Gathered:** 2026-07-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Build an automated `@firebase/rules-unit-testing` test suite that runs against the Firestore emulator and verifies the family-access permission model's security rules, replacing today's manual-only verification. Per REQUIREMENTS.md SEC-01 and SEC-02: (1) `connectionRequests`' field-scoped write-splitting (owner writes `permissions`, dependent writes `status`, cross-role writes rejected — the v0.4 Elevation-of-Privilege regression fix) and (2) `accessLogs`' `create` rule rejecting documents with unexpected/arbitrary fields beyond its validated shape. This is the final phase of v0.5 "Testing & Hardening" and depends only on Phase 8 (rules already deployed in v0.4) — independent of Phases 9-11's app-code test coverage.

</domain>

<decisions>
## Implementation Decisions

**Discussed in `--auto` mode — no user interaction; gray areas auto-resolved with recommended defaults, logged below.**

### Coverage breadth: the 3 locked success criteria plus one baseline sanity check (auto)
ROADMAP.md's Phase 12 success criteria explicitly bound scope to: (1) rules suite runs against the emulator and passes, (2) `connectionRequests` write-splitting regression coverage, (3) `accessLogs` field-shape rejection. **[auto] Decision:** Cover exactly these three, plus one additional baseline test exercising the shared `isOwner`/`isFamilyMember` helper functions against a single representative simple collection (e.g. `transactions`) — since every other collection's rule depends on these two helpers, a baseline regression test catches a broken helper before it silently breaks 9 collections at once. Do NOT attempt exhaustive per-collection coverage of all 10 collections in `firestore.rules` — that's disproportionate to this phase's stated scope and success criteria, and the shared-helper baseline test already provides regression insurance for the common logic.

### Test runner: separate from the CRA/Jest app suite (auto)
The existing `CI=true npm test` pipeline (Phases 9-11 built this up to 24 suites / 168 tests) runs via `react-scripts test` in a jsdom environment — it cannot talk to a Firestore emulator or use `@firebase/rules-unit-testing`'s Node-only APIs. **[auto] Decision:** Rules tests run as a **separate, standalone Jest suite** (own config, plain `jest` binary — not `react-scripts test`), invoked via `firebase emulators:exec --only firestore "jest --config <rules-jest-config>"` per the official `@firebase/rules-unit-testing` pattern. Add a new `npm run test:rules` script. Do NOT fold this into the main `npm test` script — keeps the fast jsdom suite fast and avoids requiring a running emulator for every `npm test` invocation (e.g. in editors/watch mode). `firebase.json` needs an `emulators.firestore` block added (currently absent — only `firestore.rules`/`firestore.indexes` are configured).

### File location and naming (auto)
**[auto] Decision:** New rules test suite lives at `src/__tests__/firestore.rules.test.js` (or `firestore-rules/` at repo root — planner's call on the exact path, following whatever keeps the standalone Jest config's `testMatch` simplest to isolate from the CRA suite). Must NOT be picked up by `react-scripts test`'s default watch/CI run — the standalone Jest config's `testPathIgnorePatterns` (for CRA) and `testMatch` (for the rules config) must mutually exclude each other.

### Claude's Discretion
- Exact rules-test file path and standalone Jest config file name/location.
- Whether to use `firebase-tools`' bundled emulator binary or a project-local `firebase-tools` devDependency (whichever is already resolvable in this environment — research to confirm firebase-tools availability).
- Exact assertions library/pattern for `assertSucceeds`/`assertFails` per official `@firebase/rules-unit-testing` docs.
- CI-friendliness (this phase does not need to wire rules tests into any CI pipeline — none exists yet in this project; local `npm run test:rules` is sufficient for this phase's scope).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Rules under test
- `firestore.rules` — the deployed security rules this phase tests. Key sections: `isOwner()`/`isFamilyMember()` helper functions (lines 6-18), `connectionRequests` match block (the SEC-01 target — field-scoped update rule), `accessLogs` match block (the SEC-02 target — `create` rule with no field-shape validation currently visible in the rule itself, meaning this phase's test will need to confirm whether shape validation already exists implicitly via Firestore's typed-field matching or must be added to `firestore.rules` as part of this phase — research must clarify this).
- `firebase.json` — current config has no `emulators` block; this phase must add one for the Firestore emulator (config-only addition, not urgent app-facing risk).

### Project scope
- `.planning/PROJECT.md` — Current Milestone: v0.5 Testing & Hardening (this is the milestone's final phase).
- `.planning/REQUIREMENTS.md` — SEC-01, SEC-02 (this phase's requirements).
- `.planning/ROADMAP.md` — Phase 12 goal and success criteria (already quoted above).
- `.planning/milestones/v0.4-ROADMAP.md` — documents the original Elevation-of-Privilege bug and fix that SEC-01 is regression-testing (Phase 8's `connectionRequests` field-scoped rule).

No other external specs/ADRs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None yet — this is the first Firestore emulator/rules-testing infrastructure in this project. No prior art to reuse; research must establish the pattern from scratch (official `@firebase/rules-unit-testing` docs).

### Established Patterns
- Every collection's rules follow the same `isOwner(uid)` / `isFamilyMember(uid)` shared-helper pattern (see `firestore.rules`) — this is why the "baseline sanity check" decision above targets these helpers via one representative collection rather than testing all 10 collections independently.
- Phase 9's `src/lib/db.test.js` established this project's in-memory-fake-store pattern for Firestore mocking in the CRA/jsdom suite — NOT applicable here, since rules tests need a real (emulated) Firestore instance to evaluate actual rule logic, not a JS-level mock.

### Integration Points
- `firebase.json` needs an `emulators.firestore.port` config block.
- New `package.json` script: `test:rules` (or similar), separate from the existing `test` script.

</code_context>

<specifics>
## Specific Ideas

No specific requirements beyond what's captured in Implementation Decisions above — user delegated this discussion to auto mode, consistent with the pattern established across Phases 9-11 of this milestone.

</specifics>

<deferred>
## Deferred Ideas

- Exhaustive per-collection rules coverage (all 10 collections in `firestore.rules`, not just the 2 named in SEC-01/SEC-02 plus one baseline) — legitimate future hardening, but disproportionate to this phase's locked success criteria. Noted for a future phase/backlog item if the rules test suite proves valuable and the team wants full coverage.
- Wiring `npm run test:rules` into a CI pipeline — no CI pipeline exists yet in this project; out of scope until one does.

</deferred>

---

*Phase: 12-firestore-rules-test-suite*
*Context gathered: 2026-07-11 via --auto (fully autonomous, no user interaction)*
