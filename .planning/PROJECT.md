# Project

**[my-app] FinanceFlow — PWA Personal Finance Tracker**

**Core Value:** A premium, Apple-style Progressive Web App (PWA) that transforms personal finance tracking into an engaging, dynamic experience using Firebase and Framer Motion.

## Context

### What This Is
A mobile-first, installable personal finance management tool built with React and Firebase. It tracks income, expenses, savings, bank accounts, and investments across custom billing cycles. The focus is on a highly polished, colorful, and playful UI/UX that feels native to iOS.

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

### Active

- [ ] Add real-time sync for external bank connections (if scope increases)
- [ ] Implement goal tracking and budgeting alerts

### Out of Scope

- [Automated Bank Sync] — Requires third-party aggregators (Plaid, etc.); MVP relies on manual entry.
- [Multi-User Shared Accounts] — All data is strictly scoped per user `uid`.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Use Firebase | Eliminates need for custom backend, provides real-time DB and Auth out of the box | Validated (v0.2) |
| Framer Motion for everything | Ensures the "Apple-level polish" and playful personality | Validated (v0.3) |
| PWA over Native App | Faster time to market while retaining mobile-first installability | Validated (v0.3) |
| Custom Billing Cycles | Better aligns with how users actually receive salaries and pay bills | Validated (v0.2) |

---
## Current State

**Version:** v0.3 (Shipped 2026-06-26)
The application has successfully implemented its MVP requirements. All foundational systems (Firebase Auth/DB, Custom Billing Cycles), analytical tools (Recharts dashboards, Portfolio tracking, Reports), and UX polish (Dark Mode, PWA, Framer Motion transitions) are live.

## Next Milestone Goals
The next major push will focus on expanding functionality beyond manual tracking, potentially including Goal Tracking, Budgeting alerts, or exploring third-party API integration for automated sync.

*Last updated: 2026-06-26 after v0.3 milestone completion*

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
