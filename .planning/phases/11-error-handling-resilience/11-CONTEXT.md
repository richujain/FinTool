# Phase 11: Error Handling & Resilience - Context

**Gathered:** 2026-07-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Fix the silent balance-adjustment failure in `AccountManager.js`, standardize genuinely-inconsistent mutation error feedback across `src/components/features` and `src/pages`, and add a React error boundary around the app's routed pages. Per REQUIREMENTS.md ERR-01 through ERR-03. Unlike Phases 9-10, this phase makes real production code changes. Depends on Phase 10 (touches the same 4 components Phase 10 just tested, plus `Settings.js`/`Bills.js`/others — sequencing here avoids touching those files twice).

</domain>

<decisions>
## Implementation Decisions

**Discussed in `--auto` mode — no user interaction; gray areas auto-resolved with recommended defaults, logged below with full rationale since this phase (unlike 9-10) changes real production behavior.**

### ERR-02 scope: full literal standardization on toast (user-confirmed)

A full audit of every `catch` block in `src/components/features/*.js` and `src/pages/*.js` (20 total) found 4 distinct patterns, not just "toast vs. silent". Claude's initial `--auto` recommendation was to leave the inline-form pattern alone (arguing it's contextual, not silent) — **the user explicitly overrode this and chose full standardization.** All 4 patterns below convert to toast:

1. **Inline `setError` state** (AccountManager add, AddAssetFlyout save, CategoryManager add, TransactionFlyout add, UpdatePriceModal update — 5 instances, byte-for-byte identical pattern: `setError("Failed to X: " + err.message)`, rendered inline in the open modal/flyout). **[user-confirmed] Decision: convert to `addToast`.** The user chose full literal consistency over Claude's contextual-UX argument — every mutation error across the app now uses the same toast mechanism, no exceptions. The `setError` state/inline-render markup can be removed if no longer used elsewhere in the same component (check per-component whether `error` state is used for anything besides display, e.g. disabling the submit button — if so, keep the state for that purpose but drive the visible message through toast instead).
2. **Toast via `addToast`** (`TransactionList.js` delete, and `Bills.js`'s 3 handlers via a local `showToast` wrapper that's just `addToast({message})` with an unused `type` param). **Decision: no change needed** — already toast-based and consistent.
3. **Native `alert()`** (`Settings.js` — update-profile, update-password, delete-account failures, 3 instances; one of these, `alert('Password updated successfully.')`, is actually a *success* message, out of scope since ERR-02 is about error feedback). **Decision: convert all 3 error-path `alert()` calls to `addToast`.** Native browser alerts are jarring and inconsistent with the rest of this app's polished, animated UI.
4. **Fully silent** (`AccountManager.js`'s `adjustAccountBalance` catch — ERR-01's explicit target; `AccountManager.js`/`CategoryManager.js`'s delete-rollback catches, which have an *implicit* signal via the item reappearing in the list but no explicit message; `Settings.js`'s logout failure). **Decision: add `addToast` error messages to all of these.** This is the actual "no user-facing feedback" gap ERR-01/ERR-02 exist to close.

**Net effect: all 20 audited catch blocks across `src/components/features` and `src/pages` end up using the same `addToast` mechanism for error feedback — genuinely zero exceptions, per the user's explicit choice.**

### ERR-01 is a specific instance of the ERR-02 pattern (confirmed)
- `AccountManager.js`'s `adjustAccountBalance` catch (item 4 above) is exactly ERR-01's target. Fixing it as part of the broader ERR-02 sweep (rather than a separate one-off patch) avoids touching `AccountManager.js` twice.

### ERR-03: one global error boundary, not per-route
- **[auto] Decision: a single `ErrorBoundary` component wraps the routed page content** (around `<AnimatedRoutes />` / the `<Routes>` tree in `App.js`), not one boundary per individual page/route. Simpler, and matches `CONCERNS.md`'s framing of the gap as "no error boundary component" (singular missing piece), not "insufficiently granular boundaries." A per-route boundary would isolate failures better (one broken page wouldn't blank siblings) but adds complexity Phase 11's scope doesn't call for — `AuthGuard`/`AppLayout` already wrap every protected route uniformly, so one boundary at that same level covers all of them.
- **Fallback UI: simple message + a "Reload" button** (`window.location.reload()`). No retry-without-reload logic, since there's no error-recovery framework in this app and a full reload is a safe, always-correct fallback for an uncaught render error. Matches this app's existing simple `try/catch` + `console.error` + safe-fallback convention (`.planning/codebase/CONVENTIONS.md`).
- **No route-based auto-recovery** (e.g., resetting the boundary via a `key` tied to `location.pathname` so navigating away self-heals without a manual reload) — legitimate future enhancement, but adds complexity beyond "graceful degradation" (CONCERNS.md's actual ask). Left as Claude's Discretion / natural follow-up, not this phase's scope.

### Claude's Discretion
- Exact toast message copy for the newly-toasted error paths (should follow the existing style already used elsewhere, e.g. `TransactionList.js`'s `"Failed to delete transaction."`).
- `Bills.js`'s unused `type` param on its local `showToast` wrapper — cosmetic, not touched this phase (not a user-facing bug, just dead code).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Audit findings driving this phase
- `.planning/codebase/CONCERNS.md` — "Inconsistent error surfacing to the user" and "No error boundary component" — the source findings this phase closes. Also "Silent balance-adjustment failure" (Known Bugs) — ERR-01's exact target.
- `.planning/codebase/CONVENTIONS.md` — error-handling convention (`try/catch` + `console.error` + safe fallback, or throw for invariant violations).
- `.planning/phases/09-core-data-layer-test-coverage/09-RESEARCH.md` and `.planning/phases/10-write-path-component-test-coverage/10-RESEARCH.md` — Jest `resetMocks: true` pitfall and mock-boundary conventions apply identically to any new tests this phase's executor writes for the fixed error paths.

### Project scope
- `.planning/PROJECT.md` — Current Milestone: v0.5 Testing & Hardening.
- `.planning/REQUIREMENTS.md` — ERR-01, ERR-02, ERR-03 (this phase's requirements).
- `.planning/ROADMAP.md` — Phase 11 goal and success criteria.

No external specs/ADRs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `useToast()` / `addToast({ message, actionLabel, onAction, duration })` from `src/context/ToastContext.js` — the single toast primitive already used everywhere; this phase's fix is exclusively wiring more `catch` blocks to call it, no new toast infrastructure needed.
- `src/components/features/TransactionList.js`'s delete-failure handler — the exact pattern to replicate for the newly-toasted error paths (`addToast({ message: 'Failed to X.', duration: 4000 })`).

### Established Patterns
- Every catch block in this codebase already follows `console.error(contextMessage, err)` first, then (inconsistently) some form of user feedback — the `console.error` call itself never needs to change, only what (if anything) happens after it.
- `AccountManager.js` and `CategoryManager.js` share byte-for-byte identical `handleDelete` structure (confirmed in Phase 10) — their delete-rollback catch blocks should get the same toast treatment for consistency with each other, not just internally.

### Integration Points
- `src/App.js` — `AnimatedRoutes`/`Routes` tree is where the new `ErrorBoundary` component wraps.
- New file needed: an `ErrorBoundary` component (likely `src/components/ErrorBoundary.js` or `src/components/layout/ErrorBoundary.js`, following this codebase's existing component-location conventions — planner's call on exact path).

</code_context>

<specifics>
## Specific Ideas

No specific requirements beyond what's captured in Implementation Decisions above — user delegated this discussion to auto mode.

</specifics>

<deferred>
## Deferred Ideas

- Route-based auto-recovery for the error boundary (reset on navigation) — legitimate future enhancement, not this phase's scope.
- `Bills.js`'s unused `type` param on `showToast` — cosmetic dead code, not a user-facing bug.
- The AccountManager/CategoryManager undo-timer-fires-after-unmount bug discovered during Phase 10 (delete proceeds even after navigating away within the undo window) — a real bug, but fixing the *timer lifecycle* is a different, larger change than this phase's error-*feedback* scope. Worth a future phase or backlog item; noted here so it isn't lost.

</deferred>

---

*Phase: 11-error-handling-resilience*
*Context gathered: 2026-07-11 via --auto (fully autonomous, no user interaction)*
