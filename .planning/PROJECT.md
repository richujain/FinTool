# [my-app] Personal Finance Tracker

## Core Value
A premium, highly interactive personal finance web app that makes tracking income and expenses an engaging experience through playful, dynamic animations and a beautiful dashboard.

## Context
The user wants a lightweight tracker to manually enter income and expenses, organize them by custom categories, and visualize the data (current balance, recent transactions, visual breakdowns like charts). The focus is heavily on the visual experience—premium, colorful, and playful, with interactive mouse-driven animations reminiscent of high-end dynamic web designs. It operates entirely locally in the browser (Local Storage) and tracks a single savings account pool.

## Requirements

### Validated
- ✓ React framework with standard build setup (existing CRA)

### Active
- [ ] Manual entry form for adding income and expenses
- [ ] Ability to create and manage custom categories
- [ ] Dashboard displaying current balance
- [ ] Dashboard displaying a list of recent transactions
- [ ] Visual breakdowns (e.g., charts/graphs) of income and expenses
- [ ] Time filtering (e.g., view by month)
- [ ] Data persistence using browser Local Storage
- [ ] Premium, playful UI with dynamic, mouse-driven animations

### Out of Scope
- Backend database or user authentication (Local Storage only)
- Multiple accounts/wallets (Tracking only one main savings pool)
- CSV/Bank statement imports (Manual entry only)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Local Storage for data | Quick to build, no accounts/backend needed | — Pending |
| Manual Entry only | Simplifies MVP, avoids complex CSV parsing | — Pending |
| Single Account | Keeps the UI and data model focused | — Pending |
| Custom Categories | Provides flexibility for the user's specific spending habits | — Pending |
| Playful/Animated Design | Creates a premium, engaging user experience | — Pending |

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

---
*Last updated: 2026-06-25 after initialization*
