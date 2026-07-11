---
phase: 8
slug: dependent-read-only-views-polish-pending
status: approved
nyquist_compliant: true
wave_0_complete: true
created: 2026-07-11
---

# Phase 8 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest + React Testing Library, via Create React App's `react-scripts test` |
| **Config file** | none — CRA built-in Jest config |
| **Quick run command** | `npm test -- --watchAll=false --testPathPattern=<file>` |
| **Full suite command** | `CI=true npm test -- --watchAll=false` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test -- --watchAll=false --testPathPattern=<changed-file>`
- **After every plan wave:** Run `CI=true npm test -- --watchAll=false`
- **Before `/gsd-verify-work`:** Full suite must be green, plus manual UAT items below (Firestore rules/live-write behavior cannot be automated in this environment)
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 08-01-01 | 01 | 0 | D-03/D-05 | T-08-01 | Dependent with `permissions.bills=false` does not see Bills in Sidebar/BottomNav | unit | `npm test -- --watchAll=false --testPathPattern=Sidebar` | ❌ W0 | ⬜ pending |
| 08-01-02 | 01 | 0 | D-03/D-05 | T-08-01 | Dependent with `permissions.transactions=false` does not see TransactionList section on Dashboard | unit | `npm test -- --watchAll=false --testPathPattern=Dashboard` | ❌ W0 | ⬜ pending |
| 08-01-03 | 01 | 0 | D-04 | — | New connection (no `permissions` field) defaults to all-`true` access | unit | `npm test -- --watchAll=false --testPathPattern=AuthContext` | ❌ W0 | ⬜ pending |
| 08-02-01 | 02 | 1 | D-06 | T-08-02 | Owner can toggle a permission and it persists | manual | — manual only — | n/a | ⬜ pending |
| 08-02-02 | 02 | 1 | Pitfall 2 | T-08-02 | Owner can update `permissions`; owner cannot update `status`; dependent can update `status`; dependent cannot update `permissions` | manual | — manual only — | n/a | ⬜ pending |
| 08-03-01 | 03 | 1 | D-08/D-09/D-10 | — | Legacy Checkup banner shows on Dashboard+Vault when stale AND owner; hidden when fresh OR dependent | unit | `npm test -- --watchAll=false --testPathPattern=LegacyCheckup` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Reconciled against the final plans (08-01 through 08-05) — see plan-checker verification, 2026-07-11.*

- [x] `src/lib/permissions.js` + `src/lib/permissions.test.js` — pure-function unit tests for the `derivePermissions`/`mergePermissions` default-merge logic (D-04), covered in plan `08-01` Task 1. Supersedes the originally-anticipated `src/context/AuthContext.test.js` — the merge logic is tested as a pure function instead of through the full context, which is equivalent (arguably better) coverage.
- [x] `src/components/layout/Sidebar.test.js` — RTL test for permission-based nav filtering, plan `08-01`.
- [x] `src/components/layout/BottomNav.test.js` — same, plus regression coverage for the new `useAuth` import, plan `08-01`.
- [x] `src/pages/Dashboard.test.js` — RTL test for TransactionList section gating + Legacy Checkup banner, plan `08-03`.
- [x] Fix stale `src/App.test.js` boilerplate ("renders learn react link") so `CI=true npm test` is a meaningful gate — plan `08-01` Task 1.
- [ ] `src/test-utils.js` (shared mock-provider helper) — intentionally not built. Each plan mocks `AuthContext`/`VaultContext` inline via `jest.mock(...)` instead; equivalent coverage without introducing a shared test-infra file this phase doesn't otherwise need.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Owner toggles a dependent's page permission and it persists to Firestore | D-06 | No Firestore emulator/rules-unit-testing configured in this environment | Log in as owner → Vault → Family Access → expand a dependent row → toggle a page off → confirm no console error and the change survives a reload |
| Firestore rules enforce field-scoped write separation (owner: `permissions` only; dependent: `status` only) | Pitfall 2 | No rules-unit-testing harness (`@firebase/rules-unit-testing`) installed | Deploy updated `firestore.rules` → as owner, attempt to write `permissions` (should succeed) and `status` (should fail) → as dependent, attempt to write `status` (should succeed) and `permissions` (should fail) |
| Dependent with a page toggled off cannot reach that page via direct URL entry | Open Question 2 / Pitfall 3 | Requires live two-account manual navigation test | Log in as dependent with e.g. Bills access revoked → type `/bills` directly in the address bar → confirm the component-level "Access restricted" gate renders instead of live data |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-07-11 (gsd-plan-checker: 0 blockers, 3 warnings — all resolved via doc reconciliation)
