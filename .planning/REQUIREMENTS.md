# Requirements: v0.5 Testing & Hardening

**Defined:** 2026-07-11
**Core Value:** A premium, Apple-style Progressive Web App (PWA) that transforms personal finance tracking into an engaging, dynamic experience using Firebase and Framer Motion.

Source: `.planning/codebase/CONCERNS.md` and `.planning/codebase/TESTING.md` (refreshed 2026-07-11 codebase audit). No new user-facing features this milestone — closing test-coverage and reliability gaps on the existing core finance engine.

## v0.5 Requirements

### Core Finance Engine Test Coverage

- [x] **TEST-01**: `src/lib/db.js`'s Firestore CRUD operations (categories, accounts, transactions, assets, recurring bills, `adjustAccountBalance`) have unit test coverage
- [x] **TEST-02**: `src/lib/dateUtils.js`'s billing-cycle math (`getBillingCycleRange`) has unit test coverage, including edge cases for start days 29/30/31 across leap and non-leap months
- [x] **TEST-03**: `AccountManager.js` has test coverage for add/edit/delete accounts, balance adjustment, and the optimistic-delete-with-undo flow (including cleanup on unmount)
- [x] **TEST-04**: `TransactionFlyout.js` has test coverage for adding and editing transactions
- [x] **TEST-05**: `AddAssetFlyout.js` has test coverage for adding and editing portfolio assets
- [x] **TEST-06**: `CategoryManager.js` has test coverage for category CRUD

### Error Handling & Resilience

- [x] **ERR-01**: The silent balance-adjustment failure in `AccountManager.js` is fixed — a failed `adjustAccountBalance` call shows the user a toast/error message instead of only `console.error`
- [x] **ERR-02**: Mutation error feedback is standardized across `src/components/features` and `src/pages` on the existing `ToastContext` toast pattern — no more mixed toast/inline/silent-console behavior for the same class of failure
- [x] **ERR-03**: A React error boundary wraps page-level routes so an uncaught render error shows a recoverable error state instead of a blank/white screen

### Security Rules Testing

- [x] **SEC-01**: A Firestore rules test suite (`@firebase/rules-unit-testing`) covers the family-access permission model on `connectionRequests` — owner can write `permissions`, dependent can write `status`, and cross-role writes are rejected (regression coverage for the v0.4 Elevation-of-Privilege fix)
- [x] **SEC-02**: The `accessLogs` collection's `create` rule has field-shape validation (rejects arbitrary/unexpected keys), with a rules test covering it

## v2 Requirements (Deferred)

### Future Features

- **FUT-01**: Goal tracking and budgeting alerts
- **FUT-02**: Real-time sync for external bank connections (if scope increases)

### Future Hardening

- **FUT-03**: Move Firebase config to `.env`-based (`REACT_APP_FIREBASE_*`) environment variables for dev/staging/prod separation
- **FUT-04**: Migrate build tooling from Create React App (`react-scripts`) to Vite
- **FUT-05**: Extract a shared `useFirestoreCollection` hook to de-duplicate `onSnapshot` boilerplate between `FinanceContext.js` and `VaultContext.js`
- **FUT-06**: Paginate `transactions`/`asset_history` Firestore reads (currently unbounded `getDocs`/`onSnapshot` with no `limit()`)

## Out of Scope

| Feature | Reason |
|---------|--------|
| New user-facing features (goal tracking, budgeting, bank sync) | This milestone is scoped to testing/hardening existing functionality; deferred to v2 Requirements above |
| CRA → Vite migration | Real tech debt (documented in CONCERNS.md) but a separate, larger effort than test coverage; deferred |
| `.env`-based Firebase config | Doesn't block testing work; deferred to avoid scope creep |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| TEST-01 | Phase 9 | Complete |
| TEST-02 | Phase 9 | Complete |
| TEST-03 | Phase 10 | Complete |
| TEST-04 | Phase 10 | Complete |
| TEST-05 | Phase 10 | Complete |
| TEST-06 | Phase 10 | Complete |
| ERR-01 | Phase 11 | Complete |
| ERR-02 | Phase 11 | Complete |
| ERR-03 | Phase 11 | Complete |
| SEC-01 | Phase 12 | Complete |
| SEC-02 | Phase 12 | Complete |
