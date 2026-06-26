---
last_mapped_date: 2026-06-26
---

# Testing

## Frameworks
- **React Testing Library**: `@testing-library/react` and `@testing-library/jest-dom` are installed.
- **Test Runner**: Jest (included in `react-scripts`).

## Testing Structure
- Currently, there are no significant unit or integration tests written (`src/App.test.js` may exist as a default CRA placeholder).
- The focus so far has been on rapid prototyping and UAT validation (via `.planning` phase plans).

## Coverage & CI
- No coverage thresholds are enforced.
- No CI/CD pipelines are configured yet.

## Future Recommendations
- Implement unit tests for `src/context/AppContext.js` to ensure the core state machine (`addTransaction`, `deleteTransaction`) operates correctly without UI intervention.
- Implement UI interaction tests for the custom Framer Motion components (e.g., `src/components/ui/select.js`).
