# Phase 9: Core Data-Layer Test Coverage - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-11
**Phase:** 09-core-data-layer-test-coverage
**Areas discussed:** None interactively — user delegated all gray areas to Claude's Discretion.

---

## Gray Areas Presented (not discussed live)

| Option | Description | Selected |
|--------|-------------|----------|
| Firestore testing strategy | Mock `firebase/firestore` vs. test against the Firestore emulator | |
| Coverage depth & priority | Deep-test all ~20 db.js functions equally, or focus depth on money-math functions | |
| `uploadReceipt` scope | Include Firebase Storage upload testing in this phase, or defer it | |

**User's response:** "Anything thatdoenst require my help." — interpreted as: skip live discussion, Claude should decide these using its own judgment.

**Resolution:** All three areas resolved under Claude's Discretion in `09-CONTEXT.md`, with rationale documented there so the reasoning is visible rather than assumed silently:
1. Mock `firebase/firestore` (matches existing codebase convention; emulator setup reserved for Phase 12's rules testing).
2. Prioritize depth on money-math functions (`adjustAccountBalance`, `addTransaction`, `updateTransaction`, `deleteTransaction`); lighter smoke tests for simple CRUD wrappers.
3. `uploadReceipt` deferred — different SDK surface (Storage, not Firestore), no money-math risk, not named in TEST-01's requirement text.

Also decided without a live question (straightforward scope consistency call, not a genuine gray area): `dateUtils.js` coverage extends to all 4 exported functions, not just `getBillingCycleRange`, since the other three are small and in the same file.

## Claude's Discretion

See `09-CONTEXT.md` `<decisions>` section for full rationale on all items above.

## Deferred Ideas

- `uploadReceipt` test coverage (Firebase Storage) — future phase if upload reliability becomes a concern.
- Firestore emulator-backed integration tests for `db.js` — future phase if mocked-SDK tests prove insufficient.
