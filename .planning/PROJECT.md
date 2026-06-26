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

### Active

- [ ] Firebase project setup (Auth, Firestore, Storage)
- [ ] Email/Password & Google Sign-In with Auth Guard routing
- [ ] User-scoped Firestore data rules based on `uid`
- [ ] Custom billing cycle start date (settings)
- [ ] Categories CRUD (custom name, color, icon)
- [ ] Accounts (Bank) CRUD with auto-updating balances
- [ ] Add/Edit/Delete transactions with flyout and optional bill attachment (Firebase Storage)
- [ ] Stocks & Bonds portfolio tracking (manual price updates)
- [ ] Dashboard summary cards (animated counters)
- [ ] Dashboard charts (donut, bar, line, trend)
- [ ] Monthly & Annual reports page
- [ ] Full PWA configuration (manifest, offline service worker, icon)
- [ ] Global dark/light mode theme toggle

### Out of Scope

- [Automated Bank Sync] — Requires third-party aggregators (Plaid, etc.); MVP relies on manual entry.
- [Multi-User Shared Accounts] — All data is strictly scoped per user `uid`.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Use Firebase | Eliminates need for custom backend, provides real-time DB and Auth out of the box | Pending |
| Framer Motion for everything | Ensures the "Apple-level polish" and playful personality | Pending |
| PWA over Native App | Faster time to market while retaining mobile-first installability | Pending |
| Custom Billing Cycles | Better aligns with how users actually receive salaries and pay bills | Pending |

---
*Last updated: 2026-06-26 after initialization*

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
