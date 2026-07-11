# Coding Conventions

**Analysis Date:** 2026-07-11

## Naming Patterns

**Files:**
- React components: PascalCase, e.g. `src/pages/Dashboard.js`, `src/components/features/TransactionList.js`
- Lowercase/kebab UI primitives (shadcn-style): `src/components/ui/confirm-modal.js`
- Utility/lib modules: camelCase, e.g. `src/lib/dateUtils.js`, `src/lib/permissions.js`, `src/utils/storage.js`
- Context providers: PascalCase + `Context` suffix, e.g. `src/context/FinanceContext.js`, `src/context/AuthContext.js`
- Test files co-located with the file under test, `.test.js` suffix, e.g. `src/lib/permissions.test.js`

**Functions:**
- camelCase throughout: `mergePermissions`, `derivePermissions`, `getBillingCycleRange`, `loadData`, `saveData`
- Hooks follow `useXxx` convention: `useAuth()`, `useFinance()`, `useTheme()`, `useToast()`

**Variables:**
- camelCase for local/state vars: `cycleRange`, `recurringBills`, `activeUid`
- Constants in `SCREAMING_SNAKE_CASE` when module-level singletons: `STORAGE_KEYS`, `DEFAULT_PERMISSIONS`, `PERMISSION_KEYS`, `PAGE_LABELS`

**Types:**
- Plain JavaScript (no TypeScript). No `.ts`/`.tsx` files in `src/`; shapes are documented via comments, not interfaces.

## Code Style

**Formatting:**
- No `.eslintrc*` or `.prettierrc*` files present; ESLint config is inlined in `package.json` (`"eslintConfig": { "extends": ["react-app", "react-app/jest"] }` — Create React App defaults).
- No dedicated Prettier config detected; formatting is whatever `react-scripts`/CRA enforces plus author discipline. Follow existing file style (2-space indent, single quotes in most files, semicolons used).

**Linting:**
- CRA's `react-app` + `react-app/jest` ESLint presets only. No custom rule overrides found.

## Import Organization

**Order (observed pattern, not enforced by tooling):**
1. External packages (React, `react-router-dom`, `firebase/firestore`, `@testing-library/*`)
2. Internal absolute-ish relative imports: contexts (`../context/...`), lib (`../lib/...`)
3. Local/sibling component imports (`./Dashboard`, `./confirm-modal`)

**Path Aliases:**
- None configured — all imports use relative paths (`../lib/firebase`, `../context/AuthContext`). `components.json` exists (shadcn-style) but code still uses relative paths rather than `@/` aliases in the files inspected.

## Error Handling

**Patterns:**
- `try/catch` wrapping side-effecting/async operations, logging via `console.error` with context string, then falling back to a safe default. Example — `src/utils/storage.js`:
  ```js
  export const loadData = (key, fallback) => {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch (error) {
      console.error(`Error loading data for key ${key}:`, error);
      return fallback;
    }
  };
  ```
- For invariant violations in Firestore data-layer code, throw descriptive `Error` objects rather than silently failing, e.g. `src/lib/db.js:132` — `throw new Error("Account does not exist!")`.
- Permission/access logic favors "fail open" over "fail closed" by explicit design decision (see `src/lib/permissions.js` comments referencing decision `D-04`): a dependent session with no matching connection record still gets full-access defaults rather than being locked out.

## Logging

**Framework:** `console.error` only (no dedicated logging library, no Sentry/observability SDK detected).

**Patterns:**
- Log only in `catch` blocks, always with a contextual message before the error object, e.g. `` console.error(`Error saving data for key ${key}:`, error) ``.

## Comments

**When to Comment:**
- Sparse, but used deliberately to explain *why* (design decisions, invariants), not *what*. Example from `src/lib/permissions.js`:
  ```js
  // Derive the effective permissions object for the active session.
  // The owner viewing their own data (isReadOnly falsy) always has full
  // access, regardless of any connection object. A dependent session
  // (isReadOnly truthy) fails open to full-access defaults when no matching
  // connection is found yet (per D-04 — fail open, not fail closed).
  ```
- Comments referencing decision IDs (`D-04`) tie code back to project decisions — follow this pattern when encoding a non-obvious business rule.

**JSDoc/TSDoc:**
- Not used. Plain `//` comments only.

## Function Design

**Size:** Small, single-purpose functions preferred, especially in `src/lib/permissions.js` (3–10 lines each). Context providers (`FinanceContext.js`) are larger due to many `useState`/`useEffect` Firestore subscriptions but keep each `useEffect` scoped to one concern.

**Parameters:** Plain positional params for utilities (`mergePermissions(rawPermissions)`, `derivePermissions(activeConnection, isReadOnly)`); props-object destructuring for components.

**Return Values:** Utilities return plain objects/arrays with clear shape; no wrapping in custom Result/Either types.

## Module Design

**Exports:** Named exports preferred for utilities/constants (`export const PERMISSION_KEYS = ...`, `export function mergePermissions(...)`). Components mix default export (page/feature components, e.g. `export default Dashboard`) and named export for smaller reusable UI pieces (e.g. `export function ConfirmModal`).

**Barrel Files:** None detected — no `index.js` re-export aggregator files found in `src/components` or `src/lib`.

**Single Source of Truth:** Shared vocabulary (e.g., the 4-page permission keys) is centralized in one module (`src/lib/permissions.js`) and imported everywhere it's needed (`AuthContext`, `VaultContext`, `Sidebar`, `BottomNav`, `FamilyAccessList`) rather than duplicated — follow this pattern for any new cross-cutting constant.

---

*Convention analysis: 2026-07-11*
