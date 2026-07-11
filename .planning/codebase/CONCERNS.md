# Codebase Concerns

**Analysis Date:** 2026-07-11

## Tech Debt

**Hardcoded Firebase config with leftover TODO comment:**
- Issue: `src/lib/firebase.js` has a stale `// TODO: Replace the following with your app's Firebase project configuration` comment above a fully populated, committed `firebaseConfig` object (apiKey, appId, etc). This is boilerplate left over from `create-react-app`/Firebase scaffolding.
- Files: `src/lib/firebase.js:6-14`
- Impact: Client-side Firebase API keys are not secrets by design (security relies on Firestore rules), but the leftover TODO signals the config was never reviewed post-scaffold, and there is no environment-based config (dev/staging/prod all point at one hardcoded project).
- Fix approach: Move config to `.env` (`REACT_APP_FIREBASE_*` vars) so different environments can be targeted without code edits, and remove the stale TODO.

**No environment-variable-based configuration:**
- Issue: No `.env` file or `REACT_APP_*` env vars are used anywhere; all config (Firebase project) is hardcoded directly in source.
- Files: `src/lib/firebase.js`, `.firebaserc`
- Impact: Cannot run against a separate dev/staging Firebase project without editing tracked source files; risk of accidentally testing against production data.
- Fix approach: Introduce `.env.development` / `.env.production` with `REACT_APP_FIREBASE_*` values consumed in `firebase.js`.

**Legacy CRA toolchain (`react-scripts`) paired with React 19:**
- Issue: `package.json` pins `react-scripts@5.0.1` (last updated for React 18-era tooling) alongside `react@^19.2.7` / `react-dom@^19.2.7`.
- Files: `package.json`
- Impact: `react-scripts` is unmaintained relative to React 19 (concurrent features, new JSX transform edge cases, ESLint plugin versions) and CRA itself is deprecated by the React team. Builds may work today but upgrades to React or transitive deps can silently break.
- Fix approach: Plan a migration to Vite or Next.js when there is a phase budget for it; until then, pin exact versions and monitor `react-scripts` compatibility issues.

**Duplicated Firestore query/listener boilerplate across contexts:**
- Issue: `FinanceContext.js` and `VaultContext.js` each hand-roll near-identical `onSnapshot` subscription setup/teardown, `uid`-scoped `where` queries, and manual unsubscribe function tracking.
- Files: `src/context/FinanceContext.js`, `src/context/VaultContext.js`
- Impact: Any bug fix (e.g., listener cleanup, error handling) must be replicated across contexts by hand; increases risk of drift.
- Fix approach: Extract a shared `useFirestoreCollection(collectionName, uid)` hook to centralize subscription logic.

**Inconsistent error surfacing to the user:**
- Issue: Some async handlers show a toast (`src/components/features/Vault/FamilyAccessList.js:43-45`), some set local `error` state shown inline (`src/components/features/TransactionFlyout.js:155-157`, `src/components/features/AccountManager.js:46-48`), and some only `console.error` with no user-facing feedback at all (`src/components/features/AccountManager.js:107-109`, adjust-balance failure).
- Files: `src/components/features/AccountManager.js`, `src/components/features/TransactionFlyout.js`, `src/components/features/Vault/FamilyAccessList.js`
- Impact: Users can silently lose data-mutation attempts (e.g., a failed balance adjustment shows nothing), leading to confusing "why didn't my edit save" reports.
- Fix approach: Standardize on the toast pattern already used in `ToastContext.js` for all mutation failures; audit every `catch` block in `src/components/features` and `src/pages` for missing user feedback.

## Known Bugs

**Silent balance-adjustment failure:**
- Symptoms: If `adjustAccountBalance` throws inside `AccountManager.js`'s `saveEdit`, the error is only logged to console; the UI simply reverts `editingId` to null with no indication to the user that the edit failed.
- Files: `src/components/features/AccountManager.js:106-110`
- Trigger: Any Firestore transaction failure during `adjustAccountBalance` (network blip, permission error, rule rejection).
- Workaround: None — user must notice the balance didn't change and retry.

## Security Considerations

**Fail-open permission model for family/dependent access:**
- Risk: `derivePermissions()` in `src/lib/permissions.js` explicitly fails open — a dependent session with no matching `connectionRequests` doc (or a doc missing the `permissions` field) is granted `DEFAULT_PERMISSIONS`, i.e. full access to dashboard/bills/portfolio/transactions.
- Files: `src/lib/permissions.js:20-36`
- Current mitigation: Documented intentionally as "D-04 — fail open, not fail closed" in code comments, and Firestore security rules (`firestore.rules`) still independently gate document-level read/write via `isFamilyMember()`, so UI-level permission gating is a convenience layer, not the sole control.
- Recommendations: Confirm this fail-open decision is acceptable for the product's threat model (a revoked/never-granted family member could see all four pages client-side, though document access is still constrained by Firestore rules' `isFamilyMember` check tied to `connectionRequests` status `accepted`). If the intent is defense-in-depth, consider failing closed for pages when no connection record exists at all (vs. existing-but-partial permissions).

**`accessLogs` collection allows unrestricted `create` by any family member:**
- Risk: `firestore.rules` lets any authenticated user who is an accepted family member of `ownerUid` create documents in `accessLogs` with no field-shape validation (`allow create: if isFamilyMember(request.resource.data.ownerUid);`), so a malicious family member could write arbitrary log content.
- Files: `firestore.rules` (accessLogs match block)
- Current mitigation: `update, delete` are locked to `false`, and reads are owner-only, limiting blast radius to spam/log-pollution rather than data tampering.
- Recommendations: Add field/type validation (`request.resource.data.keys().hasOnly([...])`) to the `create` rule to prevent arbitrary payloads.

**No Firestore rule tests:**
- Risk: `firestore.rules` implements non-trivial cross-document logic (`isFamilyMember` does an `exists()`/`get()` lookup keyed by `uid + "_" + email`), but there is no `firestore-emulator`-based rules test suite in the repo.
- Files: `firestore.rules`, `firestore.indexes.json`
- Current mitigation: `src/lib/permissions.test.js` covers the client-side permission derivation logic, but not the actual security rules enforced server-side.
- Recommendations: Add `@firebase/rules-unit-testing` tests to verify the rules directly, especially the family-member invite/accept/permission-update flows.

## Performance Bottlenecks

**Multiple independent real-time listeners per context, all gated on `activeUid` changes:**
- Problem: `FinanceContext.js` opens up to 6 separate `onSnapshot` listeners (categories, accounts, transactions, assets, assetHistory, recurringBills) and `VaultContext.js` opens 3 more (policies, legacyNotes, connectionRequests), all re-subscribed on every `activeUid`/`user` change (e.g., when a user switches between "self" and a family member's view).
- Files: `src/context/FinanceContext.js`, `src/context/VaultContext.js`
- Cause: No listener consolidation or debouncing of `activeUid` switches; rapid profile switching (self ↔ dependent) tears down and rebuilds up to 9 Firestore listeners each time.
- Improvement path: Consider a single Cloud Function-backed aggregate read for dashboard-critical data, or debounce `activeUid` transitions.

## Fragile Areas

**Billing-cycle date math (`getBillingCycleRange`):**
- Files: `src/lib/dateUtils.js`, consumed by `src/context/FinanceContext.js`
- Why fragile: Custom cycle-boundary calculation based on a user-configurable `billingCycleStartDay` (1-31); edge cases around months with fewer days (e.g., start day 31 in February) are a common source of off-by-one bugs in hand-rolled date logic.
- Safe modification: Add exhaustive unit tests for start days 29/30/31 across leap and non-leap months before changing this function.
- Test coverage: No dedicated `dateUtils.test.js` exists in the repo — this logic is currently untested in isolation.

**`AccountManager.js` optimistic-delete-with-undo pattern:**
- Files: `src/components/features/AccountManager.js` (lines ~55-90)
- Why fragile: Deletion uses a `pendingDeletes` Set + `setTimeout(5000)` to fake an "undo" window before the actual Firestore delete presumably fires elsewhere; if the component unmounts before the timer fires (e.g., user navigates away), the timer/toast `onAction` closure may reference stale state.
- Safe modification: Verify cleanup of the `setTimeout` on unmount (check for a `useEffect` cleanup); add a test simulating navigation during the undo window.
- Test coverage: No test file for `AccountManager.js` was found (`components/features` directory has no `AccountManager.test.js`).

## Scaling Limits

**Per-user Firestore listener count grows with data categories, not paginated:**
- Current capacity: All queries in `db.js`/contexts use unbounded `getDocs`/`onSnapshot(query(...))` with only a `uid ==` filter — no `limit()` clauses observed in `src/lib/db.js` collection reads.
- Limit: Users with large transaction histories (years of data) will pull the entire `transactions` collection into memory on every load/listener update, which will degrade UI responsiveness and increase Firestore read costs linearly with history size.
- Scaling path: Add pagination (`limit()` + cursor-based `startAfter()`) for `transactions` and `asset_history`, likely scoped to the active billing cycle or a rolling window, with "load more" for historical views.

## Dependencies at Risk

**`react-scripts@5.0.1` (Create React App):**
- Risk: CRA is in maintenance mode / effectively deprecated by the React core team as of 2025; no active feature development, slow security patch cadence for transitive deps (webpack, babel).
- Impact: Future React versions or Node.js LTS upgrades may require ejecting or migrating build tooling; `npm audit` on CRA projects commonly surfaces unfixable transitive vulnerabilities in dev-only dependencies.
- Migration plan: Migrate to Vite (`vite` + `@vitejs/plugin-react`) — a mechanical migration for a CRA app of this size given no custom webpack config was found.

## Missing Critical Features

**No error boundary component:**
- Problem: No `ErrorBoundary`/`componentDidCatch` implementation found in `src/components` — an uncaught render error in any page (Dashboard, Bills, Portfolio, Vault) will blank the entire app with React's default error screen (or a white screen in production).
- Blocks: Graceful degradation; users see nothing actionable when a single widget throws.

## Test Coverage Gaps

**No tests for core data layer (`db.js`) or date utilities:**
- What's not tested: `src/lib/db.js` (328 lines — all Firestore CRUD operations including `adjustAccountBalance`, `initializeDefaultsIfEmpty`) and `src/lib/dateUtils.js` (billing cycle math) have no corresponding `.test.js` files.
- Files: `src/lib/db.js`, `src/lib/dateUtils.js`
- Risk: Firestore transaction logic (e.g., account balance adjustment, which likely uses `runTransaction`) and date-boundary math are exactly the kind of logic prone to silent regressions, yet are entirely untested.
- Priority: High

**No tests for `AccountManager`, `TransactionFlyout`, `AddAssetFlyout`, `CategoryManager`:**
- What's not tested: Several of the largest, most state-heavy feature components (`AccountManager.js` 240 lines, `TransactionFlyout.js` 354 lines, `AddAssetFlyout.js` 283 lines, `CategoryManager.js` 182 lines) have no test files, despite being the primary write paths for user financial data.
- Files: `src/components/features/AccountManager.js`, `src/components/features/TransactionFlyout.js`, `src/components/features/AddAssetFlyout.js`, `src/components/features/CategoryManager.js`
- Risk: Regressions in core CRUD flows (adding transactions, adjusting balances, adding assets) would not be caught by CI.
- Priority: High

**No Firestore security rules test suite:**
- What's not tested: `firestore.rules` — see Security Considerations above.
- Files: `firestore.rules`
- Risk: A rules change (e.g., adding a new collection) could silently reintroduce a fail-open or overly permissive access path with no automated check.
- Priority: Medium

---

*Concerns audit: 2026-07-11*
