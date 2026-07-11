# Phase 10: Write-Path Component Test Coverage - Context

**Gathered:** 2026-07-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Test coverage for the four largest, most state-heavy feature components that are the primary write paths for user financial data: `AccountManager.js`, `TransactionFlyout.js`, `AddAssetFlyout.js`, `CategoryManager.js`. Per REQUIREMENTS.md TEST-03 through TEST-06. No production code changes — this phase adds tests only. Depends on Phase 9 (data-layer tests already cover the `db.js` functions these components call).

</domain>

<decisions>
## Implementation Decisions

**Discussed in `--auto` mode — no user interaction; gray areas auto-resolved with recommended defaults, logged below for audit.**

### Mock boundary
- **[auto] Mock `../../lib/db` module functions directly** (`jest.mock('../../../lib/db')`), not Firestore itself. Confirmed by reading all 4 components: each imports specific named functions directly from `../../lib/db` (`addAccount`/`adjustAccountBalance`/`deleteAccount`, `addCategory`/`deleteCategory`, `addTransaction`/`updateTransaction`, `addAsset`/`addAssetPriceHistory`/`updateAsset`/`updateAssetHistory`) — never the Firestore SDK directly. This is the natural, simple mock boundary one layer above Phase 9's `db.js` tests, and matches this codebase's established "mock all external dependencies" convention (context hooks are already mocked this way in every existing component test).

### AccountManager's optimistic-delete-with-undo pattern (fake timers required)
- **[auto] Selected: use `jest.useFakeTimers()` to test the full lifecycle, not just the immediate optimistic-hide.** `AccountManager.js` (lines 18, 59, 83) implements a `pendingDeletes` Set + `setTimeout(5000)` undo pattern — flagged as a fragile area in `.planning/codebase/CONCERNS.md` ("if the component unmounts before the timer fires, the timer/toast `onAction` closure may reference stale state... no test file for AccountManager.js was found"). Since this phase exists specifically to close that gap, testing must cover: (1) delete click immediately hides the account optimistically, (2) clicking "Undo" before the timer fires cancels it (`clearTimeout`) and the account reappears, without calling `deleteAccount`, (3) advancing fake timers past 5000ms without undo actually calls `deleteAccount`, (4) unmounting the component before the timer fires does not throw and does not call `deleteAccount` after unmount (the exact concern CONCERNS.md raised). Recommended over a shallower "just test the optimistic hide" approach because the whole point of this phase is closing that specific documented fragility.

### Scope confirmation: `uploadReceipt` still not applicable
- **[auto] Confirmed out of scope, but for a different reason than Phase 9.** Checked `TransactionFlyout.js`'s receipt field directly — it's a plain text `Input` bound to `receiptUrl` (a URL string the user types/pastes), not a file-upload widget wired to `uploadReceipt`. `uploadReceipt` (Firebase Storage) is not called by any of this phase's 4 components at all, so Phase 9's deferral decision doesn't even need to carry forward — there's nothing to defer.

### Error-handling behavior: test what exists, don't fix it
- **[auto] Test current error-feedback behavior as-is; do not standardize it.** `.planning/codebase/CONCERNS.md` documents inconsistent error surfacing across these exact 4 components (some toast, some inline error state, some silent `console.error`). Fixing that standardization is explicitly Phase 11's scope (ERR-01/ERR-02). This phase's tests should assert whatever the *current* behavior actually is for each component (e.g., "on save failure, `AccountManager` reverts `editingId` to null with no user-facing feedback" is a valid, if unflattering, test — it documents the current gap Phase 11 will close, and gives Phase 11 a regression guard once fixed).

### Claude's Discretion
- Exact test-case breakdown per component beyond the AccountManager undo pattern (e.g., how many form-validation edge cases per flyout) — left to the planner's judgment following this codebase's established smoke-test-plus-key-flows depth, similar to Phase 9's non-uniform coverage-depth approach.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Audit findings driving this phase
- `.planning/codebase/CONCERNS.md` — "AccountManager.js optimistic-delete-with-undo pattern" (Fragile Areas) and "No tests for AccountManager, TransactionFlyout, AddAssetFlyout, CategoryManager" (Test Coverage Gaps) — the source findings this phase closes.
- `.planning/codebase/TESTING.md` — established test framework, mocking conventions (mock all external dependencies, verbose behavior-driven test names).
- `.planning/phases/09-core-data-layer-test-coverage/09-RESEARCH.md` — Phase 9's verified CRA `resetMocks: true` pitfall (mock implementations must be installed in `beforeEach`, not just the `jest.mock()` factory) — applies identically here since these components are tested under the same Jest config.

### Project scope
- `.planning/PROJECT.md` — Current Milestone: v0.5 Testing & Hardening.
- `.planning/REQUIREMENTS.md` — TEST-03, TEST-04, TEST-05, TEST-06 (this phase's requirements).
- `.planning/ROADMAP.md` — Phase 10 goal and success criteria.

No external specs/ADRs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/permissions.test.js`, `src/components/features/Vault/FamilyAccessList.test.js` — existing examples of this codebase's `jest.mock()` + `describe`/`test` structure, directly reusable as the pattern template for mocking `useFinance`/`useAuth`/`useToast` context hooks (already the established pattern for every component test in this repo).
- `.planning/phases/09-core-data-layer-test-coverage/09-01-PLAN.md`'s Task 1 — the `beforeEach`-reinstalled-mock-implementations pattern from Phase 9 applies directly to mocking `../../lib/db` here (same CRA `resetMocks: true` constraint).

### Established Patterns
- All 4 components under test import specific named functions from `../../lib/db` and the `useFinance`/`useAuth`/`useToast` hooks — no direct Firestore/Firebase imports, confirmed by reading each file's import block.
- `AccountManager.js:18,59,83` — `pendingDeletes` state Set + `setTimeout(5000)` + `clearTimeout` undo pattern, the one component in this phase needing fake-timer test setup.
- `TransactionFlyout.js`'s `receiptUrl` field is a plain URL text input, not a file upload — no `uploadReceipt`/Firebase Storage interaction anywhere in this phase's scope.

### Integration Points
- None — this phase adds test files only, touching no production code paths.

</code_context>

<specifics>
## Specific Ideas

No specific requirements beyond what's captured in Implementation Decisions above — user delegated this discussion to auto mode.

</specifics>

<deferred>
## Deferred Ideas

- Standardizing error-handling feedback across these 4 components — explicitly Phase 11's scope (ERR-01/ERR-02), not this phase's. This phase tests current behavior as-is.

</deferred>

---

*Phase: 10-write-path-component-test-coverage*
*Context gathered: 2026-07-11 via --auto (fully autonomous, no user interaction)*
