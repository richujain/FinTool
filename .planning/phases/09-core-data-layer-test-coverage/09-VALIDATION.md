---
phase: 9
slug: core-data-layer-test-coverage
status: approved
nyquist_compliant: true
wave_0_complete: true
created: 2026-07-11
---

# Phase 9 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 27.5.1, via `react-scripts test` (CRA's bundled preset) |
| **Config file** | none — config lives inside `react-scripts`; `resetMocks: true` is a critical hardcoded default (mock implementations must be reinstalled in `beforeEach`, not just the `jest.mock()` factory) |
| **Quick run command** | `CI=true npx react-scripts test --watchAll=false src/lib/db.test.js` (or `src/lib/dateUtils.test.js`) |
| **Full suite command** | `CI=true npm test` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run the quick command for whichever file the task touched
- **After every plan wave:** `CI=true npm test` — all 13 existing test files must remain green alongside the 2 new ones
- **Before `/gsd-verify-work`:** Full suite green — this phase's own success criteria requires "every case passes"
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 09-01-01 | 01 | 0 | TEST-01 | — | `db.js` money-math functions (`adjustAccountBalance`, `addTransaction`, `updateTransaction`, `deleteTransaction`) covered with deep edge cases via a mocked `runTransaction` fake-store | unit | `CI=true npx react-scripts test --watchAll=false src/lib/db.test.js` | ❌ W0 | ⬜ pending |
| 09-01-02 | 01 | 0 | TEST-01 | — | `db.js` simple CRUD wrappers (categories/accounts/assets/recurring-bills/preferences) covered with smoke tests | unit | `CI=true npx react-scripts test --watchAll=false src/lib/db.test.js` | ❌ W0 | ⬜ pending |
| 09-02-01 | 02 | 0 | TEST-02 | — | `dateUtils.js`'s `getBillingCycleRange` covered for start days 29/30/31 across leap/non-leap months | unit | `CI=true npx react-scripts test --watchAll=false src/lib/dateUtils.test.js` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/lib/db.test.js` — new file, covers TEST-01
- [ ] `src/lib/dateUtils.test.js` — new file, covers TEST-02
- [ ] No shared fixtures/framework install needed — matches this codebase's existing "no shared `__fixtures__` directory" convention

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

**Approval:** approved 2026-07-11 (gsd-plan-checker: 0 real blockers, 1 procedural + 1 doc-state warning — both resolved via doc reconciliation)
