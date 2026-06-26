# Phase 4: Portfolio & Reports

## Domain
Investment tracking (Stocks & Bonds) with manual price updates and historical monthly reporting views.

## Canonical Refs
- ROADMAP.md
- REQUIREMENTS.md
- PROJECT.md

## Decisions

### 1. Asset Price History
- **Decision**: Log price updates historically to support a portfolio trendline.
- **Backdating**: Allow users to backdate price entries when adding new assets so they can immediately build historical charts for existing investments.

### 2. Monthly Reports Differentiation
- **Decision**: Feature Month-over-month (MoM) % changes and Top 3 highest expenses.
- **Exporting**: Implement lightweight, client-side exports. Use CSV generation for Excel compatibility and the browser's native `window.print()` functionality for PDF export.

### 3. Portfolio Categorization
- **Decision**: Use rigid categories (e.g., Stocks, Bonds, Recurring Deposits, Other) to properly manage asset allocation and generate accurate portfolio breakdowns.

### 4. Asset Sales & Maturation
- **Decision**: Mark sold/matured assets as "Closed/Sold". This keeps their historical value intact for past charts but hides them from the active current portfolio view.

## Codebase Context
- Recharts is available and configured for visualizations.
- `framer-motion` is used globally for UI transitions.
- Firebase Firestore will be used to store historical price logs as a subcollection or separate collection tied to the asset.
- `dateUtils.js` contains custom billing cycle logic that must be respected for the monthly reports.
