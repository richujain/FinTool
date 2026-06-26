# Phase 3 Discussion Log

- **Dashboard Timeframe**: The user requested This Month, Last Month, This Year, and All Time timeframes. Month views must adhere to the billing cycle logic, shifting standard month boundaries (e.g., 5th to 5th).
- **Chart Interaction & Drill-down**: The user confirmed they want the charts to be fully interactive.
- **Empty States**: The user opted for Apple-style ghosted placeholders with clear call-to-actions.
- **Summary Card Animations**: The user confirmed ticking up spring animations.
- **Edge Cases Approved**: 
  - Short month billing cycle snapping (e.g. Feb 28th).
  - Negative savings deficit indicated via UI colors (Red) and dipping below a $0 baseline.
  - Active chart filters clear automatically when switching global timeframes to prevent "0 result" ghost town states.
