# Phase 3 Context: Dashboard & Charts

## Domain
Visualizing the user's financial data on the main dashboard using Recharts and summary cards.

## Decisions

### Timeframe & Billing Cycles
- **Scope:** Dashboard supports "This Month", "Last Month", "This Year", and "All Time".
- **Billing Cycle Logic:** "Month" views strictly adhere to the user's custom billing cycle date (e.g., 5th to 5th).
- **Edge Case:** If a cycle start date exceeds the days in the current month (e.g., 31st in February), it must snap to the last day of the month using standard banking logic.

### Chart Interactivity
- **Filtering:** Clicking on chart elements (like a slice in the Category Donut Chart) acts as an active filter, updating the dashboard's transaction list to show only those specific items.
- **Filter Clashing:** Switching the global timeframe automatically clears any active chart-level filters to prevent confusing "0 results" empty states.

### Empty States & UI
- **Empty States:** For new users with no data, charts should display Apple-style ghosted/blurred placeholder graphics with a polished "Get Started" or "Log your first expense" call-to-action overlay.
- **Summary Cards:** Number counters (like total savings) should use spring animations to "tick up" from zero on page load.
- **Deficit States:** If expenses exceed income (negative savings), the summary card must turn a subtle red/warning color, and the line chart should visually indicate dropping below a $0 baseline.

## Canonical Refs
- ROADMAP.md
- REQUIREMENTS.md
