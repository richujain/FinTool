# Phase 11: Error Handling & Resilience - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-11
**Phase:** 11-error-handling-resilience
**Mode:** `--auto` (fully autonomous, no user interaction)
**Areas discussed:** ERR-02 standardization scope (audited all 20 catch blocks in scope), ERR-03 error boundary placement and fallback UI design.

---

## ERR-02 standardization scope

Audited every `catch` block in `src/components/features/*.js` and `src/pages/*.js` (20 total) and found 4 distinct patterns, not a simple toast/silent binary:

| Pattern | Files | Claude's initial recommendation | User's decision |
|---------|-------|----------------------------------|------------------|
| Inline `setError` (5 instances, identical shape) | AccountManager, AddAssetFlyout, CategoryManager, TransactionFlyout, UpdatePriceModal | Leave as-is (contextual UX argument) | **Convert to toast — full standardization, no exceptions** |
| Toast via `addToast` (already consistent) | TransactionList, Bills.js ×3 | No change needed | No change needed |
| Native `alert()` (3 error-path instances) | Settings.js | Convert to toast | Convert to toast |
| Fully silent (console.error only) | AccountManager.adjustAccountBalance (ERR-01), AccountManager/CategoryManager delete-rollback, Settings.js logout | Add toast | Add toast |

**User's response:** "Convert everything to toast" — explicitly overriding Claude's contextual-UX recommendation for the inline-form pattern in favor of literal, full standardization. All 20 audited catch blocks now converge on the same `addToast` mechanism.

## ERR-03 error boundary design

| Option | Description | Selected |
|--------|-------------|----------|
| Single global boundary wrapping routed pages | Wraps `<AnimatedRoutes />`/`<Routes>` in App.js, one implementation | ✓ |
| Per-route boundary | One boundary per page, isolates failures better | Not selected — more complexity than CONCERNS.md's "no error boundary" framing calls for |

**Fallback UI:** simple message + Reload button (`window.location.reload()`). No retry-without-reload, no route-based auto-recovery — both are legitimate future enhancements, deferred.

## Claude's Discretion

- Exact toast message copy for newly-toasted paths (follow existing style, e.g. TransactionList's "Failed to delete transaction.").
- Exact file path for the new ErrorBoundary component.

## Deferred Ideas

- Route-based auto-recovery for the error boundary.
- `Bills.js`'s unused `type` param on `showToast` (cosmetic, not user-facing).
- The AccountManager/CategoryManager undo-timer-fires-after-unmount bug (discovered in Phase 10) — real bug, different scope (timer lifecycle, not error feedback), noted for a future phase/backlog item.
