# Roadmap

**[my-app] FinanceFlow — PWA Personal Finance Tracker**

## Milestones

- ✅ **v0.2 Core Finance Engine** — Phases 1-2 (shipped 2026-06-26)

## Phases

<details>
<summary>✅ v0.2 Core Finance Engine (Phase 1-2) — SHIPPED 2026-06-26</summary>

### Phase 1: Auth & Foundation
**Goal**: Set up Firebase, Authentication, and basic app shell routing.
- **Plans**:
  - Configure Firebase project (Auth, Firestore, Storage)
  - Build Login and Register pages (Email + Google Auth)
  - Implement Auth Guard and protected routes
  - Initialize PWA manifest and basic service worker

### Phase 2: Core Finance Engine
**Goal**: Build the data layer and core CRUD for categories, accounts, and transactions.
- **Plans**:
  - Write Firestore security rules and set up data context
  - Build custom Categories management (CRUD)
  - Build Accounts (Bank) management (CRUD)
  - Build Add/Edit/Delete Transaction flyout
  - Implement Bill attachment upload to Firebase Storage
  - Implement custom billing cycle logic

</details>

### Phase 3: Dashboard & Charts
**Goal**: Visualize the user's financial data on the main dashboard.
- **Plans**:
  - Build Dashboard summary cards with animated number counters
  - Integrate Recharts and build Category Donut Chart
  - Build Income vs Expense Bar Chart
  - Build Savings Rate Line Chart (last 6 months)
  - Build Accounts summary card on Dashboard

### Phase 4: Portfolio & Reports
**Goal**: Add investment tracking and historical monthly reporting.
- **Plans**:
  - Build Stocks & Bonds portfolio page
  - Implement manual asset price updates and gain/loss calculation
  - Build Monthly Reports page with month selector
  - Ensure all charts render correctly for historical months

### Phase 5: Polish & PWA
**Goal**: Finalize the "Apple-level" UI/UX and ensure PWA installability.
- **Plans**:
  - Implement global Framer Motion transitions (pages, cards, flyouts)
  - Implement global Dark/Light mode toggle
  - Perform mobile responsiveness audit and UI polish
  - Finalize PWA offline caching strategy and install prompts
