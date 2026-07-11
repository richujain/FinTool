# Phase 9: Core Data-Layer Test Coverage - Context

**Gathered:** 2026-07-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Unit test coverage for `src/lib/db.js` (Firestore CRUD operations, including the `adjustAccountBalance`/`addTransaction`/`updateTransaction`/`deleteTransaction` money-math transaction logic) and `src/lib/dateUtils.js` (billing-cycle date math), per REQUIREMENTS.md TEST-01 and TEST-02. No production code changes — this phase adds tests only, closing the highest-priority gap identified in the 2026-07-11 codebase audit (`.planning/codebase/CONCERNS.md`).

</domain>

<decisions>
## Implementation Decisions

### Claude's Discretion

The user opted out of live discussion for this phase ("anything that doesn't require my help") and delegated the following technical calls, made with rationale below so the reasoning is visible rather than silently assumed:

- **Firestore testing strategy — mock `firebase/firestore`, not the emulator.** Every `db.js` function calls the Firestore SDK directly with no abstraction layer, so tests must intercept the SDK somehow. Chose `jest.mock('firebase/firestore')` over the Firestore Local Emulator Suite because: (1) it matches 100% of this codebase's existing test convention per `.planning/codebase/TESTING.md` — every current test mocks its external dependencies, none use a live/emulated backend; (2) it keeps this phase fast and self-contained, no new dev-environment dependency; (3) Phase 12 already scopes emulator setup specifically for Firestore *rules* testing (`@firebase/rules-unit-testing`), which cannot be mocked since it tests the rules engine itself — that's the natural place for emulator infrastructure to land, not here. `runTransaction`'s callback-based API needs a mocked `transaction` object exposing `.get()`/`.update()`/`.set()`/`.delete()` against an in-test fake document store, so the mock can validate the actual read-then-write logic inside each transaction (e.g. `updateTransaction`'s cross-account balance reversal), not just that Firestore functions were called.
- **Coverage depth is prioritized, not uniform.** `db.js` has ~20 exported functions. Deep, edge-case-heavy tests go on the money-math functions with real logic: `adjustAccountBalance`, `addTransaction`, `updateTransaction` (including its same-account vs. cross-account balance-reversal branches), `deleteTransaction`. Lighter smoke tests (confirm the right Firestore function fires with the right collection/id/data shape) are sufficient for simple one-line CRUD wrappers: category/account/asset/recurring-bill add/update/delete, `addAssetPriceHistory`, `updateAssetHistory`, `addBillPayment`, `getUserPreferences`/`updateUserPreferences`, `initializeDefaultsIfEmpty`. Rationale: bugs in the transaction/balance functions silently corrupt user financial data (the exact risk this phase exists to close); bugs in a one-line wrapper are unlikely and low-blast-radius by comparison. This is a prioritization of testing effort, not a scope cut — every exported function still gets at least a smoke test.
- **`uploadReceipt` is out of scope for this phase.** It's Firebase *Storage* (`ref`/`uploadBytes`/`getDownloadURL`), a different SDK surface with no money-math logic, and TEST-01's requirement text enumerates "categories, accounts, transactions, assets, recurring bills, `adjustAccountBalance`" without mentioning it. File-upload testing is a distinct concern from financial-data integrity; leave it untested for now rather than scope-creep this phase.
- **`dateUtils.js` scope covers all 4 exported functions**, not just `getBillingCycleRange`. `getPreviousBillingCycleRange`, `getYearRange`, and `getAllTimeRange` are small and in the same file being newly tested — covering only one function while leaving the other three (one of which, `getPreviousBillingCycleRange`, directly composes `getBillingCycleRange`) untested in the same PR would be an inconsistent stopping point. `getBillingCycleRange` still gets the deepest edge-case coverage (start days 29/30/31 across leap/non-leap months, per TEST-02) since it has the actual date-wrapping logic; the other three are lighter, more straightforward assertions.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Audit findings driving this phase
- `.planning/codebase/CONCERNS.md` — "No tests for core data layer (`db.js`) or date utilities" and "Fragile Areas: Billing-cycle date math" — the source finding this phase closes.
- `.planning/codebase/TESTING.md` — established test framework, file organization, mocking patterns, and conventions to follow (Jest + RTL, co-located `.test.js`, `jest.mock()` for all external dependencies, verbose behavior-driven test names).
- `.planning/codebase/CONVENTIONS.md` — error-handling pattern (`try/catch` + `console.error` + fallback, or throw a descriptive `Error` for invariant violations, e.g. `db.js:132`'s `"Account does not exist!"`).

### Project scope
- `.planning/PROJECT.md` — Current Milestone: v0.5 Testing & Hardening.
- `.planning/REQUIREMENTS.md` — TEST-01, TEST-02 (this phase's requirements).
- `.planning/ROADMAP.md` — Phase 9 goal and success criteria.

No external specs/ADRs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Existing test files already establish every pattern this phase needs — no new testing infrastructure required. See `src/lib/permissions.test.js` for the pure-function testing style (relevant to `dateUtils.js`), and any `src/components/features/*.test.js` file (e.g. `FamilyAccessList.test.js`) for the `jest.mock()` + `describe`/`test` structure (relevant to mocking `firebase/firestore` in `db.test.js`).

### Established Patterns
- Test files are co-located with the file under test (`src/lib/db.js` → `src/lib/db.test.js`, `src/lib/dateUtils.js` → `src/lib/dateUtils.test.js`), matching every existing test file in the repo.
- Verbose, full-sentence test names documenting the exact scenario and expected outcome (per `.planning/codebase/TESTING.md` — this is the established house style, not optional).
- `db.js:93` (`adjustAccountBalance`) already has a comment documenting its exact contract ("This automatically creates a 'Balance Adjustment' transaction for the difference") — tests should assert against this documented contract.
- `db.js:126-133` (`addTransaction`) throws `new Error("Account does not exist!")` as an invariant violation rather than failing silently — this is the one function in the file that already fails loud; its test should confirm the throw happens and propagates (not swallowed).

### Integration Points
- None — this phase adds test files only, touching no production code paths, no new imports needed in `src/lib/db.js` or `src/lib/dateUtils.js` themselves.

</code_context>

<specifics>
## Specific Ideas

No specific requirements beyond what's captured in Implementation Decisions above — the user delegated implementation details.

</specifics>

<deferred>
## Deferred Ideas

- `uploadReceipt` test coverage — explicitly deferred, see Claude's Discretion above. Not urgent (no money-math risk) but could be picked up in a future phase if Firebase Storage upload reliability becomes a concern.
- Firestore emulator-backed integration tests for `db.js` (as opposed to mocked-SDK unit tests) — not pursued this phase per the testing-strategy decision above, but could be revisited later if mocked tests prove insufficient to catch a real transaction-semantics bug.

</deferred>

---

*Phase: 09-core-data-layer-test-coverage*
*Context gathered: 2026-07-11 via discussion (user delegated technical decisions)*
