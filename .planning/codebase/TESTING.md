# Testing Patterns

**Analysis Date:** 2026-07-11

## Test Framework

**Runner:**
- Jest, via Create React App's `react-scripts test` (no standalone `jest.config.*` file — config lives inside CRA's built-in Jest preset).

**Assertion Library:**
- `@testing-library/jest-dom` (custom DOM matchers like `.toBeInTheDocument()`).

**Testing Utilities:**
- `@testing-library/react` (`render`, `screen`, `fireEvent`)
- `@testing-library/user-event`
- `@testing-library/dom`

**Run Commands:**
```bash
npm test                # Runs react-scripts test (watch mode by default)
CI=true npm test        # Single run, non-interactive, for CI
```
No separate coverage/watch scripts are defined beyond the single `test` script in `package.json`.

## Test File Organization

**Location:**
- Co-located with the file under test, same directory, e.g. `src/pages/Dashboard.js` + `src/pages/Dashboard.test.js`, `src/lib/permissions.js` + `src/lib/permissions.test.js`.

**Naming:**
- `<ComponentOrModule>.test.js` — matches source filename exactly with `.test.js` appended.

**Current coverage (13 test files):**
- `src/App.test.js`
- `src/registerServiceWorker.test.js`
- `src/lib/permissions.test.js`
- `src/pages/Dashboard.test.js`
- `src/pages/Bills.test.js`
- `src/pages/Vault.test.js`
- `src/pages/Portfolio.test.js`
- `src/components/ui/confirm-modal.test.js`
- `src/components/layout/BottomNav.test.js`
- `src/components/layout/Sidebar.test.js`
- `src/components/features/LegacyCheckupBanner.test.js`
- `src/components/features/AccessRestricted.test.js`
- `src/components/features/Vault/FamilyAccessList.test.js`

## Test Structure

**Suite Organization:**
```javascript
describe('Dashboard', () => {
  beforeEach(() => {
    mockUseFinance.mockReturnValue(DEFAULT_FINANCE);
  });

  test('isReadOnly=false renders full dashboard content including TransactionList and no AccessRestricted', () => {
    mockUseAuth.mockReturnValue({ /* ... */ });
    renderDashboard();
    expect(screen.getByTestId('transaction-list-stub')).toBeInTheDocument();
  });
});
```

**Patterns:**
- `describe(<UnitName>)` blocks group tests per component or per exported function (e.g. separate `describe('mergePermissions', ...)` and `describe('derivePermissions', ...)` within one `permissions.test.js`).
- Test names are long, descriptive full sentences documenting the exact scenario and expected outcome (e.g. `'isReadOnly=true with permissions.dashboard=true but permissions.transactions=false renders Summary Cards/Charts normally but AccessRestricted in place of TransactionList'`). Follow this verbose, behavior-driven naming style for new tests rather than terse names.
- `beforeEach` used to reset/seed mock hook return values before every test (avoids cross-test bleed).
- A local `setup(props = {})` or `renderDashboard()` helper function is defined per test file to DRY up repeated `render(...)` calls with default props, returning `{ ...utils, onClose, onConfirm }`-style objects (see `confirm-modal.test.js`).
- `beforeAll` used for global environment shims that must exist before any render, e.g. `window.matchMedia` polyfill in `App.test.js`.

## Mocking

**Framework:** Jest's built-in `jest.fn()` / `jest.mock()` (no separate mocking library).

**Patterns:**
```javascript
// Mock context hooks used by the component under test
const mockUseAuth = jest.fn();
jest.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

// Mock heavy/irrelevant child components as simple stub divs with data-testid
jest.mock('../components/features/TransactionList', () => () => <div data-testid="transaction-list-stub" />);
jest.mock('../components/features/charts/CategoryDonutChart', () => ({
  CategoryDonutChart: () => <div data-testid="category-donut-chart-stub" />,
}));

// Per-test, configure return value
mockUseAuth.mockReturnValue({
  currentUser: { uid: 'owner-uid' },
  isReadOnly: false,
  permissions: { dashboard: true, bills: true, portfolio: true, transactions: true },
});
```

**What to Mock:**
- All context hooks the component consumes (`useAuth`, `useFinance`, `useTheme`, `useToast`) — tests never touch real Firebase/Firestore.
- Child feature components not under test, replaced with `data-testid`-tagged stub divs so assertions can check presence/absence without rendering their internals.
- External browser APIs not implemented in jsdom (e.g. `window.matchMedia`) via manual polyfill in `beforeAll`.

**What NOT to Mock:**
- The component/module actually under test — rendered for real via `render()` from Testing Library.
- Simple pure utility functions like `mergePermissions`/`derivePermissions` are tested directly with real inputs/outputs, no mocking needed.

## Fixtures and Factories

**Test Data:**
```javascript
const DEFAULT_FINANCE = {
  transactions: [],
  categories: [],
  preferences: { billingCycleStartDay: 1 },
  cycleRange: { startDate: new Date('2026-01-01'), endDate: new Date('2026-01-31') },
  recurringBills: [],
};
```
- Plain module-level constant objects defined at the top of each test file representing default/baseline state, then overridden per-test via `mockUseX.mockReturnValue({ ...DEFAULT, override })`.

**Location:**
- Inline in each test file — no shared `__fixtures__` or `test-utils` directory detected.

## Coverage

**Requirements:** None enforced (no coverage threshold config found in `package.json` or a separate Jest config).

**View Coverage:**
```bash
CI=true npm test -- --coverage
```
(Standard CRA flag; not wired into an npm script.)

## Test Types

**Unit Tests:**
- Pure function modules tested directly with input/output assertions (`src/lib/permissions.test.js`).

**Integration Tests:**
- Component-level tests using React Testing Library render + mocked contexts/children, asserting on rendered DOM via `screen.getByText`/`getByTestId`/`queryBy...` (most `.test.js` files fall in this category: `Dashboard.test.js`, `Bills.test.js`, `confirm-modal.test.js`, etc.). This is the dominant test type in this codebase.

**E2E Tests:**
- Not used. No Cypress/Playwright config or `e2e/` directory detected.

## Common Patterns

**Conditional Rendering Assertions:**
```javascript
expect(screen.getByText('Access Restricted')).toBeInTheDocument();
expect(screen.queryByTestId('transaction-list-stub')).not.toBeInTheDocument();
```
Use `getBy*` to assert presence (throws if missing) and `queryBy*` to assert absence (returns null instead of throwing).

**Router-dependent Components:**
```javascript
function renderDashboard() {
  return render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>
  );
}
```
Wrap any component using `react-router-dom` hooks/links in `<MemoryRouter>` for tests.

**Interaction Testing:**
```javascript
const utils = render(<ConfirmModal isOpen={true} onClose={onClose} onConfirm={onConfirm} .../>);
fireEvent.click(screen.getByText('Confirm'));
expect(onConfirm).toHaveBeenCalled();
```
Use `fireEvent` plus `jest.fn()` callback props to verify user interaction wiring.

---

*Testing analysis: 2026-07-11*
