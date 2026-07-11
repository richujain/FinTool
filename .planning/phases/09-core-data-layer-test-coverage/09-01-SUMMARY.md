---
phase: 09-core-data-layer-test-coverage
plan: 01
subsystem: testing
tags: [jest, firestore-mocking, unit-tests, db-layer]
dependency_graph:
  requires: []
  provides:
    - "src/lib/db.test.js unit test suite covering 23 of 24 db.js exports"
    - "reusable fake-transaction-store Firestore mock pattern (first in this repo)"
  affects:
    - "src/lib/db.js (test coverage only, zero production changes)"
tech_stack:
  added: []
  patterns:
    - "jest.mock('firebase/firestore', ...) with bare jest.fn()s + all .mockImplementation() installed in beforeEach (CRA resetMocks:true workaround)"
    - "Map-backed fake Firestore document store keyed by '<collection>/<id>' path strings, shared by getDoc/setDoc/addDoc/updateDoc/deleteDoc and the runTransaction fake's tx.get/update/set/delete"
key_files:
  created:
    - src/lib/db.test.js
  modified: []
decisions:
  - "Task 1 imported all 23 non-uploadReceipt exports up front (even though only 4 are tested in Task 1) so Task 2 could append describe blocks without touching the import/mock block again, per the plan's explicit instruction."
  - "initializeDefaultsIfEmpty's empty-collection test asserts addDoc call count (5) and category-name presence via arrayContaining, order-insensitive, per RESEARCH.md's resolved Open Question #1."
metrics:
  duration: "~4 minutes (2 task commits, 14:25-14:29 IST)"
  completed: 2026-07-11
status: complete
---

# Phase 9 Plan 1: Core Data-Layer Test Coverage (db.js) Summary

Unit test coverage for all 23 non-`uploadReceipt` exports of `src/lib/db.js`, using a hand-rolled `jest.mock('firebase/firestore')` fake-transaction-store that lets tests assert on resulting document/balance state after the real `db.js` arithmetic runs — not just that a mocked SDK function was called.

## What Was Built

`src/lib/db.test.js` — a single new test file, 37 passing tests across 23 `describe` blocks:

- **Deep money-math coverage** (Task 1): `adjustAccountBalance`, `addTransaction`, `updateTransaction`, `deleteTransaction` — 15 tests covering the no-op balance-equal case, income/expense adjustment doc writes, cross-account and same-account transaction updates, missing-account throw propagation (`.rejects.toThrow('Account does not exist!')` with `fakeStore.size` unchanged), and unconditional-delete-but-conditional-balance-update semantics.
- **Smoke coverage** (Task 2): 22 tests across the remaining 19 exports — category/account/asset/recurring-bill CRUD wrappers, `addAssetPriceHistory`/`updateAssetHistory`, `addBillPayment` (asserts both its own write and its composed `updateRecurringBill` call), `getUserPreferences`/`updateUserPreferences`, and `initializeDefaultsIfEmpty` (5-call count + category-name presence, order-insensitive).

**Mock architecture** (top of file, shared by all tests):
- `jest.mock('./firebase', () => ({ db: {}, storage: {} }))` — prevents real Firebase SDK side effects at import time.
- `jest.mock('firebase/firestore', ...)` declares bare `jest.fn()`s for the 12 Firestore functions `db.js` uses; every `.mockImplementation()` is installed in a top-level `beforeEach()` (not the factory) because CRA's Jest preset hardcodes `resetMocks: true`, which strips factory-level implementations after the first test.
- A `fakeStore` `Map`, reset each test, keyed by `"<collection>/<id>"` path strings, backs `getDoc`/`setDoc`/`addDoc`/`updateDoc`/`deleteDoc` and a hand-rolled `runTransaction` fake whose `tx.get/update/set/delete` read/write the same store. `runTransaction`'s mock has no try/catch around `updateFn(tx)`, so a thrown error (e.g. `addTransaction`'s invariant check) correctly rejects the outer promise.

## Verification

- `CI=true npx react-scripts test --watchAll=false src/lib/db.test.js` — 37/37 passed after both tasks.
- `CI=true npm test -- --watchAll=false` (full suite) — 14 test suites / 93 tests passed (13 pre-existing suites + `db.test.js`).
- `git diff --stat src/lib/db.js` — empty; confirmed zero production code changes.

## Deviations from Plan

None — plan executed exactly as written. Both tasks' acceptance criteria were met on the first implementation pass with no auto-fixes needed.

## Known Stubs

None.

## Threat Flags

None — this phase adds test files only, touching zero production code paths, per its own threat model (no applicable STRIDE threats).

## Self-Check: PASSED

- FOUND: src/lib/db.test.js
- FOUND: 97e5012 (test(09-01): add mock architecture and deep money-math tests for db.js)
- FOUND: cf1fac7 (test(09-01): add smoke tests for remaining db.js CRUD wrappers and preferences)
