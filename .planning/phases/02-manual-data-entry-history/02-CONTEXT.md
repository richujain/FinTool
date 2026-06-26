# Phase 2 Context: Core Finance Engine

## Domain
Building the data layer and core CRUD for categories, accounts, and transactions, including custom billing cycle logic and Firebase Storage integration for bill attachments.

## Decisions

### 1. Billing Cycle Logic
- Users select a specific start date (e.g., the 5th). The cycle runs from that date to the day before it in the next month (e.g., 5th to the 4th).
- **Edge Case handled:** If a user selects a date like the 31st, months with fewer days will cap out at their last valid day (e.g., Feb 28th/29th).

### 2. Category Defaults
- Pre-populate a standard default list of categories (e.g., Food, Rent, Salary, Utilities) for new users upon first login so they don't start with an empty state.

### 3. Transaction Entry UI
- The Add/Edit/Delete Transaction UI will be a **side panel** on desktop screens, and a **centered modal** on mobile screens.

### 4. Account Balances
- The `currentBalance` will be stored directly on the Account document for fast reads.
- **Manual Adjustments:** Users can manually override the balance if it's incorrect. Under the hood, this will automatically generate a "Balance Adjustment" transaction for the difference so that the mathematical ledger stays perfectly balanced.

## Canonical Refs
- `ROADMAP.md` (Phase 2)
- `REQUIREMENTS.md` (Core Finance Engine)
