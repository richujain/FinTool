# Project

**[my-app] FinanceFlow — PWA Personal Finance Tracker**

**Core Value:** A premium, Apple-style Progressive Web App (PWA) that transforms personal finance tracking into an engaging, dynamic experience using Firebase and Framer Motion.

## Context

### What This Is
A mobile-first, installable personal finance management tool built with React and Firebase. It tracks income, expenses, savings, bank accounts, and investments across custom billing cycles. As of v0.4, it also supports family legacy and wealth management: a "Vault" for life insurance and secure notes, and a delegated-access system letting an account owner grant family members a controlled, permission-scoped view into their finances. As of v0.5, the core finance engine and its primary write-path components carry real automated test coverage, mutation error feedback is fully standardized, a global error boundary prevents render crashes from blanking the app, and the family-access Firestore security rules have their own automated regression suite (including a real production security-rules fix). The focus is on a highly polished, colorful, and playful UI/UX that feels native to iOS.

### Why It Matters
Finance tools are often dry and boring. FinanceFlow uses micro-interactions, vibrant colors, and smooth transitions to make tracking money satisfying and frictionless, encouraging better financial habits.

### Technical Foundation
- **Frontend:** React (CRA), TailwindCSS, Radix/shadcn UI
- **Animations:** Framer Motion (for all interactions)
- **Backend/DB:** Firebase (Firestore, Auth, Storage)
- **PWA:** Service Worker + Web App Manifest
- **Charts:** Recharts (to be installed)

## Requirements

### Validated

- ✓ [Existing UI Primitives] — existing glassmorphism buttons, inputs, sheets, and selects
- ✓ [Transaction History Shell] — existing transaction list component with category mapping
- ✓ [Framer Motion Foundation] — existing `framer-motion` setup for sheets and dropdowns
- ✓ [Firebase setup & Auth] — Email/Password, Google Sign-In, Auth Guard
- ✓ [Core Finance Engine] — Custom billing cycles, Categories CRUD, Accounts CRUD, Transactions CRUD
- ✓ [Dashboard & Charts] — Animated counters, Recharts integration (Donut, Bar, Line)
- ✓ [Portfolio & Reports] — Stocks & Bonds tracking, manual updates, MoM reports
- ✓ [Polish & PWA] — Global Dark/Light mode, Service Worker offline caching, Framer Motion page transitions
- ✓ [Legacy & Life Insurance "Vault"] — v0.4: policy tracking, beneficiaries, secure Legacy Notes with privacy warnings, Asset Directory aggregating total estate value (PDF document upload descoped — see Out of Scope)
- ✓ [Delegated Emergency Access] — v0.4: in-app invite/accept flow, "Viewing As" impersonation, granular per-page permission toggles (editable before or after acceptance), field-scoped Firestore rules as the real security boundary, defense-in-depth UI gating against direct-URL navigation, yearly Legacy Checkup staleness reminder
- ✓ [Core Finance Engine Test Coverage] — v0.5: `db.js` (CRUD + `adjustAccountBalance` money-math) and `dateUtils.js` (billing-cycle edge cases) unit-tested; `AccountManager`, `TransactionFlyout`, `AddAssetFlyout`, `CategoryManager` write-path components tested including optimistic-delete-with-undo lifecycles
- ✓ [Error Handling & Resilience] — v0.5: silent `adjustAccountBalance` failure fixed, all mutation error feedback standardized on toast (zero exceptions, including auth pages), global `ErrorBoundary` prevents render crashes from blanking the app
- ✓ [Firestore Rules Test Suite] — v0.5: `@firebase/rules-unit-testing` emulator suite covers `connectionRequests`' field-scoped write-splitting (v0.4 Elevation-of-Privilege regression coverage) and a real, previously-undetected `accessLogs` field-shape validation gap (fixed and deployed to production)

### Active

- [ ] Add real-time sync for external bank connections (if scope increases)
- [ ] Implement goal tracking and budgeting alerts

### Out of Scope

- [Automated Bank Sync] — Requires third-party aggregators (Plaid, etc.); MVP relies on manual entry.
- [Multi-User Shared Accounts] — All data is strictly scoped per user `uid`.
- [PDF policy document uploads to Firebase Storage] — Descoped during Phase 6 to avoid unexpected Firebase Storage billing costs; users record policy numbers/coverage details as text instead.

<details>
<summary>✅ v0.5 Testing & Hardening — SHIPPED 2026-07-12 (archived milestone goal)</summary>

**Goal:** Close the test-coverage gap on the core finance engine (the part of the app that predates this session's testing discipline) and fix the real bugs the codebase audit surfaced, without adding new user-facing features.

**Delivered:**
- Test coverage for `src/lib/db.js` (Firestore CRUD, `adjustAccountBalance`) and `src/lib/dateUtils.js` (billing-cycle math)
- Test coverage for `AccountManager.js`, `TransactionFlyout.js`, `AddAssetFlyout.js`, `CategoryManager.js` — the primary write paths for financial data
- Fixed the silent balance-adjustment failure and standardized error feedback (toast, zero exceptions) across mutation handlers, including a real Information Disclosure leak in `Settings.js`/`Login.js`/`Register.js`
- Global React error boundary so a single component crash doesn't blank the whole app
- Firestore rules test suite (`@firebase/rules-unit-testing`) covering the family-access permission model, plus a real `accessLogs` field-shape validation fix deployed to production

See `.planning/milestones/v0.5-ROADMAP.md` for full phase-by-phase details.

</details>

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Use Firebase | Eliminates need for custom backend, provides real-time DB and Auth out of the box | Validated (v0.2) |
| Framer Motion for everything | Ensures the "Apple-level polish" and playful personality | Validated (v0.3) |
| PWA over Native App | Faster time to market while retaining mobile-first installability | Validated (v0.3) |
| Custom Billing Cycles | Better aligns with how users actually receive salaries and pay bills | Validated (v0.2) |
| Option B (Delegated Access) | Allows dependents to log in safely without sharing passwords, providing read-only access to Vault | Validated (v0.4) |
| Skip Firebase Storage for policy PDFs | Avoid unexpected Firebase Storage billing costs; users record policy details as text instead | Validated (v0.4) |
| Dependents may view (not just be locked out of) transactional data | Account owner's explicit call during discuss-phase, overriding the original requirement's literal wording — only create/edit actions need blocking | Validated (v0.4) |
| Granular per-page permission model (dashboard/bills/portfolio/transactions), fail-open defaults | Owner wanted finer control than a binary read-only flag, and existing connections must not silently lose access when the feature ships | Validated (v0.4) |
| Field-scoped Firestore security rules are the real access-control boundary; UI nav-hiding is convenience only | Client-side gating alone doesn't stop direct URL navigation or devtools writes — server-side field scoping (`diff().affectedKeys().hasOnly(...)`) closes both the Elevation-of-Privilege and Information-Disclosure gaps | Validated (v0.4) |
| Full literal error-feedback standardization ("zero exceptions") over a narrower contextual-UX recommendation | User explicitly chose consistency over per-context judgment — every mutation catch block across `src/components/features` and `src/pages` uses the same `addToast` mechanism, no exceptions | Validated (v0.5) |
| Single global `ErrorBoundary` (not per-route) | Matches `CONCERNS.md`'s framing of the gap as one missing piece, not insufficient granularity; simpler, and `AuthGuard`/`AppLayout` already wrap every protected route uniformly | Validated (v0.5) |
| Firestore rules test suite lives outside `src/` (repo root, `firestore-rules/`) | Keeps it fully isolated from CRA's `react-scripts test` (jsdom) by directory placement alone — zero Jest ignore-pattern config needed on either side | Validated (v0.5) |
| Production security-rule deploys require direct, first-person user confirmation, never a relayed approval | An executor subagent correctly refused a relayed "user approved" message twice this milestone (ErrorBoundary visual checkpoint, `accessLogs` rule deploy) — this is now an established process precedent for any future irreversible/production action | Validated (v0.5) |

---
## Current State

**Version:** v0.5 (Shipped 2026-07-12)
The application has shipped its Testing & Hardening milestone: the core finance engine's data layer and primary write-path components now carry real automated test coverage, all mutation error feedback is standardized on toast with zero exceptions (closing a real silent-failure bug and an information-disclosure leak), a global error boundary prevents render crashes from blanking the app, and the family-access Firestore security rules have their own automated regression suite — including a real, previously-undetected `accessLogs` field-shape validation gap that was fixed and deployed to production. 24 CRA test suites / 168 tests, plus 19 Firestore rules tests, all green.

**Known open items carried into the next milestone:**
- The `AccountManager`/`CategoryManager` undo-delete `setTimeout` has no unmount cleanup — delete still fires after the component unmounts within the undo window. Discovered during Phase 10, not yet scheduled for a fix (different scope than v0.5's error-feedback focus).
- Firestore rules coverage is intentionally not exhaustive — only `connectionRequests`, `accessLogs`, and one baseline collection (`transactions`) have dedicated test suites; the other 7 collections share the same helper functions but aren't independently tested.
- `npm run test:rules` is not wired into any CI pipeline (none exists yet in this project).
- Phase 6 (v0.4) still has no formal VERIFICATION.md — long-standing, low-priority gap, accepted as an override at v0.4's close.

## Next Milestone Goals
Explore Goal Tracking or Budgeting alerts as the next feature area (both already noted in Active requirements above), or real-time bank sync if scope increases. The deferred undo-timer-cleanup bug and CI pipeline setup are also reasonable candidates for a future hardening pass.

*Last updated: 2026-07-12 after v0.5 milestone*

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state
