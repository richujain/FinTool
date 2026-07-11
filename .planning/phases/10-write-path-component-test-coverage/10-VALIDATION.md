---
phase: 10
slug: write-path-component-test-coverage
status: approved
nyquist_compliant: true
wave_0_complete: true
created: 2026-07-11
---

# Phase 10 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 27.5.1, via `react-scripts test` (CRA's bundled preset) |
| **Config file** | none — `resetMocks: true` hardcoded default (mock implementations must be reinstalled in `beforeEach`, carried forward from Phase 9) |
| **Quick run command** | `CI=true npx react-scripts test --watchAll=false <file>.test.js` |
| **Full suite command** | `CI=true npm test` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run the single test file the task touched
- **After every plan wave:** `CI=true npm test` — 15 existing test suites / 109 tests must remain green alongside the 4 new files
- **Before `/gsd-verify-work`:** Full suite green — this phase's success criteria requires "every case passes"
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 10-01-01 | 01 | 0 | TEST-03 | — | `AccountManager.js` CRUD + balance adjustment + full undo lifecycle (optimistic hide, undo-cancels, timer-fires-delete, unmount-does-not-throw-but-delete-still-proceeds per verified correction) | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/features/AccountManager.test.js` | ❌ W0 | ⬜ pending |
| 10-02-01 | 02 | 0 | TEST-04 | — | `TransactionFlyout.js` add/edit transactions | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/features/TransactionFlyout.test.js` | ❌ W0 | ⬜ pending |
| 10-03-01 | 03 | 0 | TEST-05 | — | `AddAssetFlyout.js` add/edit portfolio assets | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/features/AddAssetFlyout.test.js` | ❌ W0 | ⬜ pending |
| 10-04-01 | 04 | 0 | TEST-06 | — | `CategoryManager.js` category CRUD + undo lifecycle (same fake-timer treatment as AccountManager) | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/features/CategoryManager.test.js` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/components/features/AccountManager.test.js` — covers TEST-03
- [ ] `src/components/features/TransactionFlyout.test.js` — covers TEST-04
- [ ] `src/components/features/AddAssetFlyout.test.js` — covers TEST-05
- [ ] `src/components/features/CategoryManager.test.js` — covers TEST-06
- [ ] No shared fixtures/framework install needed

---

## Manual-Only Verifications

*All phase behaviors have automated verification — this is a test-only phase with no UI or live-integration surface requiring manual checks.*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-07-11 (gsd-plan-checker: 0 issues, including explicit verification of the unmount-assertion correction)
