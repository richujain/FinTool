# Project

**[my-app] FinanceFlow — PWA Personal Finance Tracker**

**Core Value:** A premium, Apple-style Progressive Web App (PWA) that transforms personal finance tracking into an engaging, dynamic experience using Firebase and Framer Motion.

## Context

### What This Is
A mobile-first, installable personal finance management tool built with React and Firebase. It tracks income, expenses, savings, bank accounts, and investments across custom billing cycles. As of v0.4, it also supports family legacy and wealth management: a "Vault" for life insurance and secure notes, and a delegated-access system letting an account owner grant family members a controlled, permission-scoped view into their finances. The focus is on a highly polished, colorful, and playful UI/UX that feels native to iOS.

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

### Active

- [ ] Add real-time sync for external bank connections (if scope increases)
- [ ] Implement goal tracking and budgeting alerts

### Out of Scope

- [Automated Bank Sync] — Requires third-party aggregators (Plaid, etc.); MVP relies on manual entry.
- [Multi-User Shared Accounts] — All data is strictly scoped per user `uid`.
- [PDF policy document uploads to Firebase Storage] — Descoped during Phase 6 to avoid unexpected Firebase Storage billing costs; users record policy numbers/coverage details as text instead.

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

---
## Current State

**Version:** v0.4 (Shipped 2026-07-11)
The application has shipped its Legacy & Wealth Management milestone: a Vault for life insurance and secure notes, an Asset Directory estate-value summary, and a delegated-access system letting an account owner invite family members with granular, per-page, live-editable permissions — backed by server-side Firestore rules, not just UI hiding. 13 test suites / 56 tests passing.

## Next Milestone Goals
Explore Goal Tracking or Budgeting alerts as the next feature area (both already noted in Active requirements above), or real-time bank sync if scope increases. Also worth a follow-up: Phase 6 never got a formal VERIFICATION.md — low priority since Phase 7/8 both built on top of it successfully, but worth backfilling via `/gsd-secure-phase` or `/gsd-audit-uat` if the gap starts to matter.

*Last updated: 2026-07-11 after v0.4 milestone completion*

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
