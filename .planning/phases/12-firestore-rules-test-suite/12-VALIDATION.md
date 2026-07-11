---
phase: 12
slug: firestore-rules-test-suite
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-07-11
---

# Phase 12 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest (bundled binary from `react-scripts@5.0.1`'s `node_modules/.bin/jest`, invoked directly via a standalone config — NOT `react-scripts test`), `testEnvironment: 'node'` |
| **Config file** | `jest.rules.config.js` (NEW, this phase) |
| **Quick run command** | `npm run test:rules` (wraps `firebase emulators:exec --only firestore "node_modules/.bin/jest --config jest.rules.config.js"`) |
| **Full suite command** | Same command — entire rules suite, no further splitting needed for this phase's scope. `CI=true npm test` (existing CRA suite) must ALSO stay green — confirms the new `firestore-rules/` directory isn't picked up by `react-scripts test` |
| **Estimated runtime** | ~15-25 seconds (emulator boot + test run) for `test:rules`; ~4 seconds for the existing CRA suite (24 suites/168 tests, unaffected) |

---

## Sampling Rate

- **After every task commit:** `npm run test:rules` (only meaningful command for this phase — one emulator instance per run, no faster subset)
- **After every plan wave:** `npm run test:rules` AND `CI=true npm test` (confirms zero regression in Phases 9-11's 168 tests, confirms rules-test directory placement doesn't leak into the CRA suite)
- **Before `/gsd-verify-work`:** Both suites green, plus (if the `accessLogs` rule fix was deployed) a manual spot-check that the live Firestore rules reflect the new shape-validation clause
- **Max feedback latency:** ~25 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 12-01-01 | 01 | 0 | SEC-01, SEC-02 | — | Emulator/tooling foundation: `firebase.json` emulators block, `jest.rules.config.js`, `package.json` `test:rules` script + devDependencies, `firestore-rules/` test directory scaffold | infra | `npm run test:rules` (suite boots and runs, even with 0 assertions yet) | ❌ Wave 0 — this phase creates it | ⬜ pending |
| 12-01-02 | 01 | 0 | SEC-01 | T-12-01 | `connectionRequests` field-scoped update rule: owner writes `permissions` (pass), dependent writes `status` (pass), cross-role rejection ×2, extra-key rejection ×2, dot-notation bypass attempt (rejected), baseline `isOwner`/`isFamilyMember` sanity via `transactions` (4 cases) | integration (rules-engine) | `npm run test:rules` | ❌ Wave 0 — this phase creates it | ⬜ pending |
| 12-01-03 | 01 | 0 | SEC-02 | T-12-02 | `accessLogs` `create` rule gains `request.resource.data.keys().hasOnly([...])` shape validation (currently MISSING — see RESEARCH.md CRITICAL FINDING); rules test confirms unexpected-field documents are rejected. **Redeploying the fixed rule to the live `personal-finance-tool-3f441` project is a separate, explicitly gated sub-step requiring direct user confirmation before `firebase deploy --only firestore:rules` runs** — this is production security-rule infrastructure, not reversible via a simple code revert once deployed | integration (rules-engine) + manual deploy gate | `npm run test:rules` (local rule-fix verification); `checkpoint:human-verify` before the real deploy command | ❌ Wave 0 — this phase creates it | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `firestore-rules/firestore.rules.test.js` — covers SEC-01 + SEC-02 + baseline (does not exist yet)
- [ ] `jest.rules.config.js` — standalone Node-environment Jest config (does not exist yet)
- [ ] `firebase.json`'s `emulators` block — does not exist yet
- [ ] `package.json`'s `test:rules` script + `@firebase/rules-unit-testing`/`firebase-tools` devDependencies — does not exist yet
- [ ] `firestore.rules`'s `accessLogs` `create` rule shape-validation clause — does not exist yet (required before the SEC-02 test can pass; per RESEARCH.md CRITICAL FINDING, this is a real rule change, not just a test)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|--------------------|
| `accessLogs` rule fix deployed to the live Firebase project | SEC-02 | This is an irreversible-in-spirit, production-infrastructure change (live security rules on `personal-finance-tool-3f441`) — automation must not push this without direct user confirmation, distinct from any local test passing | Before running `firebase deploy --only firestore:rules --project personal-finance-tool-3f441`: confirm `npm run test:rules` passes locally against the emulator with the new rule, present the exact rule diff to the user, and get explicit confirmation before deploying. After deploy, a quick manual spot-check (e.g. attempt an out-of-shape write from the app or console) is optional but recommended. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies (plus 1 documented `checkpoint:human-verify`-equivalent gate on the production deploy sub-step)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 25s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
