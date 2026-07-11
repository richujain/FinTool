---
phase: 11
slug: error-handling-resilience
status: approved
nyquist_compliant: true
wave_0_complete: true
created: 2026-07-11
---

# Phase 11 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 27.5.1, via `react-scripts test` (CRA's bundled preset) |
| **Config file** | none — `resetMocks: true` hardcoded default (carried forward from Phase 9/10) |
| **Quick run command** | `CI=true npx react-scripts test --watchAll=false <file>.test.js` |
| **Full suite command** | `CI=true npm test` |
| **Estimated runtime** | ~35 seconds |

---

## Sampling Rate

- **After every task commit:** Run the single test file the task touched
- **After every plan wave:** `CI=true npm test` — full suite must stay green, including Phase 9/10's suites (this phase's own success criterion #4)
- **Before `/gsd-verify-work`:** Full suite green
- **Max feedback latency:** 35 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 11-01-01 | 01 | 0 | ERR-01, ERR-02 | T-11-01 | `AccountManager.js`/`CategoryManager.js` catch blocks converted to `addToast`; stale Phase 10 assertions rewritten | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/features/AccountManager.test.js` and `CategoryManager.test.js` | ✅ exists, rewrite | ⬜ pending |
| 11-02-01 | 02 | 0 | ERR-02 | T-11-01 | `TransactionFlyout.js`/`AddAssetFlyout.js`/`UpdatePriceModal.js` catch blocks converted; missing `ToastContext` mocks added | unit/component | Per-file commands, incl. new `UpdatePriceModal.test.js` | ✅/❌ mixed | ⬜ pending |
| 11-03-01 | 03 | 0 | ERR-02 | T-11-01 | `Settings.js`'s 3 `alert()` error paths converted to toast (removes raw `err.message` leak) | unit/component | `CI=true npx react-scripts test --watchAll=false src/pages/Settings.test.js` (new) | ❌ Wave 0 | ⬜ pending |
| 11-04-01 | 04 | 0 | ERR-03 | T-11-02 | New `ErrorBoundary` class component catches render errors, shows recoverable fallback | unit/component | `CI=true npx react-scripts test --watchAll=false src/components/layout/ErrorBoundary.test.js` (new) | ❌ Wave 0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/components/layout/ErrorBoundary.test.js` — new, covers ERR-03
- [ ] `src/components/features/UpdatePriceModal.test.js` — new, no prior test existed
- [ ] `src/pages/Settings.test.js` — new, no prior test existed
- [ ] Rewrite 5 stale assertions in existing Phase 10 test files (AccountManager ×2, CategoryManager ×1, AddAssetFlyout ×1, TransactionFlyout ×1) that currently assert the old silent/inline behavior
- [ ] Add missing `jest.mock('../../context/ToastContext', ...)` to `TransactionFlyout.test.js` and `AddAssetFlyout.test.js` (both will crash once `useToast()` is added to those components without this mock)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|--------------------|
| ErrorBoundary fallback UI renders correctly in light and dark mode | ERR-03 | Visual/aesthetic confirmation (spacing, color, icon rendering) isn't meaningfully asserted by RTL/jsdom — needs a human eye in a real browser | Plan 11-04's `checkpoint:human-verify` task: trigger a render error, confirm the fallback screen matches 11-UI-SPEC.md in both themes |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies (plus 1 documented `checkpoint:human-verify` task in 11-04)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 35s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-07-11 (gsd-plan-checker: 0 issues)
