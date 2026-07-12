# Roadmap

**[my-app] FinanceFlow — PWA Personal Finance Tracker**

## Milestones

- 🚧 **v0.5 Testing & Hardening** — Phases 9-12 (in progress)
- ✅ **v0.4 Legacy & Wealth Management** — Phases 6-8 (shipped 2026-07-11)
- ✅ **v0.3 Full App & PWA Polish** — Phases 3-5 (shipped 2026-06-26)
- ✅ **v0.2 Core Finance Engine** — Phases 1-2 (shipped 2026-06-26)

## Phases

**Phase Numbering:**

- Integer phases (9, 10, 11, 12): Planned milestone work
- Decimal phases (9.1, 9.2, ...): Urgent insertions, execute between their surrounding integers

### 🚧 v0.5 Testing & Hardening (In Progress)

**Milestone Goal:** Close the test-coverage gap on the core finance engine (the part of the app that predates this session's testing discipline) and fix the real bugs the codebase audit surfaced, without adding new user-facing features.

- [x] **Phase 9: Core Data-Layer Test Coverage** - Unit tests for `db.js` (Firestore CRUD/transactions) and `dateUtils.js` (billing-cycle math) (completed 2026-07-11)
- [x] **Phase 10: Write-Path Component Test Coverage** - Test coverage for `AccountManager`, `TransactionFlyout`, `AddAssetFlyout`, `CategoryManager` (completed 2026-07-11)
- [x] **Phase 11: Error Handling & Resilience** - Fix the silent balance-adjustment failure, standardize toast error feedback, add a React error boundary (completed 2026-07-11)
- [x] **Phase 12: Firestore Rules Test Suite** - Automated `@firebase/rules-unit-testing` coverage for the family-access permission model (completed 2026-07-12)

<details>
<summary>✅ v0.4 Legacy & Wealth Management (Phase 6-8) — SHIPPED 2026-07-11</summary>
(Archived. See `.planning/milestones/v0.4-ROADMAP.md` for details)
</details>

<details>
<summary>✅ v0.3 Full App & PWA Polish (Phase 3-5) — SHIPPED 2026-06-26</summary>
(Archived. See `.planning/milestones/v0.3-ROADMAP.md` for details)
</details>

<details>
<summary>✅ v0.2 Core Finance Engine (Phase 1-2) — SHIPPED 2026-06-26</summary>
(Archived. See `.planning/milestones/v0.2-ROADMAP.md` for details)
</details>

## Phase Details

### Phase 9: Core Data-Layer Test Coverage

**Goal**: The core finance engine's pure-logic modules — `src/lib/db.js` (Firestore CRUD operations and the `adjustAccountBalance` transaction) and `src/lib/dateUtils.js` (billing-cycle math) — have unit test coverage, closing the highest-priority gap flagged in the codebase audit before any of that logic is touched again.
**Depends on**: Phase 8 (v0.4, last shipped phase)
**Requirements**: TEST-01, TEST-02
**Success Criteria** (what must be TRUE):

  1. `npm test` runs a new `src/lib/db.test.js` exercising categories/accounts/transactions/assets/recurring-bills CRUD plus `adjustAccountBalance`, and every case passes.
  2. `npm test` runs a new `src/lib/dateUtils.test.js` exercising `getBillingCycleRange` for start days 29/30/31 across leap and non-leap months, and every case passes.
  3. A regression introduced in `adjustAccountBalance`'s transaction logic or the billing-cycle boundary math now fails a test instead of shipping silently.

**Plans**: 2/2 plans complete

Plans:

- [x] 09-01-PLAN.md — `src/lib/db.test.js`: mock architecture + deep money-math tests (adjustAccountBalance/addTransaction/updateTransaction/deleteTransaction) + smoke tests for all remaining CRUD wrappers
- [x] 09-02-PLAN.md — `src/lib/dateUtils.test.js`: getBillingCycleRange deep edge-case matrix + getPreviousBillingCycleRange/getYearRange/getAllTimeRange coverage

### Phase 10: Write-Path Component Test Coverage

**Goal**: The four largest, most state-heavy feature components — `AccountManager`, `TransactionFlyout`, `AddAssetFlyout`, `CategoryManager` — the primary write paths for user financial data, have test coverage for their core CRUD flows.
**Depends on**: Phase 9
**Requirements**: TEST-03, TEST-04, TEST-05, TEST-06
**Success Criteria** (what must be TRUE):

  1. `npm test` runs a new `AccountManager.test.js` covering add/edit/delete accounts, balance adjustment, and the optimistic-delete-with-undo flow (including cleanup on unmount), and every case passes.
  2. `npm test` runs a new `TransactionFlyout.test.js` covering adding and editing transactions, and every case passes.
  3. `npm test` runs a new `AddAssetFlyout.test.js` covering adding and editing portfolio assets, and every case passes.
  4. `npm test` runs a new `CategoryManager.test.js` covering category CRUD, and every case passes.

**Plans**: 4/4 plans complete

Plans:

- [x] 10-01-PLAN.md — `AccountManager.test.js`: mock architecture + CRUD/balance-adjustment tests + fake-timer optimistic-delete-with-undo lifecycle (including corrected unmount case)
- [x] 10-02-PLAN.md — `TransactionFlyout.test.js`: add/edit-mode core flow tests + duplicate-recurring-bill warning dialog + failure path
- [x] 10-03-PLAN.md — `AddAssetFlyout.test.js`: add-mode branching (price-history call sequencing, ticker uppercasing) + edit-mode pre-fill/dedup-guard tests
- [x] 10-04-PLAN.md — `CategoryManager.test.js`: category CRUD tests + fake-timer optimistic-delete-with-undo lifecycle (including corrected unmount case)

**UI hint**: yes

### Phase 11: Error Handling & Resilience

**Goal**: Mutation failures are never silent, and a single component's render crash no longer blanks the whole app.
**Depends on**: Phase 10 (touches the same components just covered by new tests, so fixing error handling here avoids a second pass through the same files)
**Requirements**: ERR-01, ERR-02, ERR-03
**Success Criteria** (what must be TRUE):

  1. A failed `adjustAccountBalance` call in `AccountManager.js` shows the user a toast error message (previously only logged to console with no user-facing feedback).
  2. Every mutation `catch` block in `src/components/features` and `src/pages` uses the shared `ToastContext` toast pattern — no remaining mixed toast/inline/silent-console behavior for the same class of failure.
  3. A React error boundary wraps page-level routes; an uncaught render error on any page shows a recoverable error state instead of a blank/white screen.
  4. `npm test` still passes in full (including Phase 9 and Phase 10's new suites), confirming the standardization didn't regress existing behavior.

**Plans**: 5/5 plans complete

Plans:

- [x] 11-01-PLAN.md — `AccountManager.js`/`CategoryManager.js`: convert 5 catch blocks to toast (incl. ERR-01's adjustAccountBalance fix), remove dead inline-error state, rewrite 3 stale Phase-10 assertions
- [x] 11-02-PLAN.md — `TransactionFlyout.js`/`AddAssetFlyout.js`/`UpdatePriceModal.js`: convert 3 catch blocks to toast, add missing ToastContext test mocks, create net-new UpdatePriceModal.test.js
- [x] 11-03-PLAN.md — `Settings.js`: convert 3 alert()s + 1 silent catch to toast (closes an information-disclosure leak), create net-new Settings.test.js
- [x] 11-04-PLAN.md — New `ErrorBoundary` class component wrapping `<AnimatedRoutes />` in `App.js`, with RTL test suite and a human visual-verification checkpoint
- [x] 11-05-PLAN.md — (gap closure) `Login.js`/`Register.js`: convert 4 catch blocks to toast, closing 11-VERIFICATION.md's ERR-02 gap — the last 2 src/pages files missed by the original scope

**UI hint**: yes

### Phase 12: Firestore Rules Test Suite

**Goal**: The family-access permission model's Firestore security rules are covered by an automated rules test suite, replacing today's manual-only verification.
**Depends on**: Phase 8 (rules already deployed in v0.4; this phase's tooling and scope is independent of Phases 9-11)
**Requirements**: SEC-01, SEC-02
**Success Criteria** (what must be TRUE):

  1. A `@firebase/rules-unit-testing` rules test suite runs against the Firestore emulator and passes.
  2. Rules tests confirm the owner can write `permissions` on `connectionRequests`, the dependent can write `status`, and each role's write to the other's field is rejected (regression coverage for the v0.4 Elevation-of-Privilege fix).
  3. Rules tests confirm the `accessLogs` collection's `create` rule rejects a document containing an unexpected/arbitrary field beyond its validated shape.

**Plans**: 2/2 plans complete

Plans:

- [x] 12-01-PLAN.md — Emulator/tooling foundation + `connectionRequests` field-scoped update rule test suite (SEC-01, 9 cases incl. dot-notation bypass) + baseline `isOwner`/`isFamilyMember` sanity suite via `transactions` (4 cases)
- [x] 12-02-PLAN.md — `accessLogs` create rule shape-validation fix + SEC-02 test suite (5 cases), then gated deploy of the fix to the live Firebase project (checkpoint:human-verify — user confirmed directly, deployed 2026-07-12)

## Progress

**Execution Order:** Phases execute in numeric order: 9 → 10 → 11 → 12

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 9. Core Data-Layer Test Coverage | v0.5 | 2/2 | Complete    | 2026-07-11 |
| 10. Write-Path Component Test Coverage | v0.5 | 4/4 | Complete    | 2026-07-11 |
| 11. Error Handling & Resilience | v0.5 | 5/5 | Complete    | 2026-07-11 |
| 12. Firestore Rules Test Suite | v0.5 | 2/2 | Complete    | 2026-07-12 |

Progress for Phases 1-8 (v0.2-v0.4, all shipped) is archived in `.planning/milestones/`.
