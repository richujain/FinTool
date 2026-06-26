# Requirements

## Scope
This project is a mobile-first, installable personal finance management Progressive Web App (PWA) built with React and Firebase.

## User Stories

### Authentication & Foundation (Phase 1)
- As a user, I want to securely log in with my Email/Password or Google account so my financial data is protected.
- As a user, I want to be redirected to the login page if I try to access the dashboard unauthenticated.
- As a user, I want my data to be strictly scoped to my own account so no one else can see it.

### Core Finance Engine (Phase 2)
- As a user, I want to set a custom billing cycle start date (e.g., the 5th of the month) so my financial summaries match my actual pay cycle.
- As a user, I want to create, edit, and delete custom categories with specific colors and icons to organize my spending.
- As a user, I want to manage my bank accounts (Savings, Current, Credit Card) with starting balances so I can track where my money lives.
- As a user, I want to add an income or expense transaction with a description, amount, category, account, and date.
- As a user, I want to attach a photo or PDF of my bill/receipt to a transaction for future reference.

### Dashboard & Charts (Phase 3)
- As a user, I want to see my total income, expenses, and net savings for the current billing cycle at a glance on my dashboard.
- As a user, I want to see a breakdown of my spending by category using a donut chart.
- As a user, I want to see my income vs. expenses for the cycle in a bar chart.
- As a user, I want to see my savings rate over the last 6 months in a line chart.

### Portfolio & Reports (Phase 4)
- As a user, I want to track my stocks, bonds, mutual funds, and ETFs in a separate portfolio section.
- As a user, I want to manually update the current price of my assets to see my total gains or losses.
- As a user, I want to view detailed financial reports for any past month using a month selector.

### Polish & PWA (Phase 5)
- As a user, I want the app to feel incredibly smooth and native-like with Apple-level animations and transitions.
- As a user, I want to toggle between dark and light modes depending on my preference.
- As a user, I want to install the app on my phone's home screen (PWA) and use it offline when my connection drops.

## Acceptance Criteria
1. **Firebase Integration**: Auth, Firestore, and Storage are correctly configured and security rules strictly enforce `uid` checks.
2. **Billing Cycles**: All charts, lists, and summaries dynamically calculate based on the user's custom billing cycle settings (defaulting to the 1st of the month).
3. **Responsive UI**: The layout functions perfectly on mobile devices, tablets, and desktops using Tailwind CSS.
4. **Motion**: Framer Motion is utilized for page transitions, flyouts, and modals (no harsh page reloads).
5. **PWA**: Lighthouse PWA audit passes; `manifest.json` and service worker are correctly implemented.
