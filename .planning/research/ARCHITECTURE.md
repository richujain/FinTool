# Project Research — Architecture

## Component Boundaries
- **UI Layer**: React components styled with CSS and animated with Framer Motion.
- **State Layer**: React Context or high-level component state to hold the transactions list and categories.
- **Storage Layer**: A utility service or hook that reads/writes the JSON stringified transactions array to `window.localStorage`.

## Data Flow
1. User submits a transaction form.
2. The transaction (with a generated UUID, amount, type, date, category) is appended to the React state.
3. A `useEffect` hook listens to state changes and persists the entire array to Local Storage.
4. Dashboard reads from the state, calculates totals, and passes aggregated data to the Chart components.

## Build Order
1. Setup storage utilities and basic data structures.
2. Build the manual entry forms (Income/Expense).
3. Build the transaction list and custom category management.
4. Build the dashboard calculations and charts.
5. Add the premium animation layer (Framer Motion).
