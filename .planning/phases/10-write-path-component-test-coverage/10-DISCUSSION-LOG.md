# Phase 10: Write-Path Component Test Coverage - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-11
**Phase:** 10-write-path-component-test-coverage
**Mode:** `--auto` (fully autonomous, no user interaction)
**Areas discussed:** Mock boundary, AccountManager undo-pattern testing depth, uploadReceipt scope confirmation, error-handling test scope.

---

## Mock boundary

| Option | Description | Selected |
|--------|-------------|----------|
| Mock `../../lib/db` module functions | One layer above Firestore; matches how the 4 components actually import their write functions | ✓ |
| Mock `firebase/firestore` directly (Phase 9's approach) | Would duplicate Phase 9's mock architecture unnecessarily — these components never import Firestore directly | |

**Selected:** Mock `../../lib/db` — confirmed via direct import-block inspection of all 4 files.

## AccountManager optimistic-delete-with-undo testing depth

| Option | Description | Selected |
|--------|-------------|----------|
| Full lifecycle with `jest.useFakeTimers()` | Test optimistic hide, undo-cancels, timer-fires-delete, unmount-cleanup | ✓ (recommended) |
| Shallow — just test the immediate optimistic hide | Simpler, but doesn't close the exact fragility CONCERNS.md flagged | |

**Selected:** Full lifecycle with fake timers — this phase exists specifically to close the CONCERNS.md-flagged gap.

## uploadReceipt scope

**Finding:** Not applicable — `TransactionFlyout.js`'s receipt field is a plain URL text input, not a file-upload widget. No component in this phase touches `uploadReceipt`.

## Error-handling test scope

**Selected:** Test current behavior as-is (including documented gaps like AccountManager's silent balance-adjustment failure). Do NOT standardize/fix error feedback — that's Phase 11's explicit scope.

## Claude's Discretion

- Exact test-case breakdown per component beyond the AccountManager undo pattern — left to planner judgment.

## Deferred Ideas

- Standardizing error-handling feedback — Phase 11's scope, not this phase's.
