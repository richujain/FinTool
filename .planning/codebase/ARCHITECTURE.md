<!-- refreshed: 2026-07-11 -->
# Architecture

**Analysis Date:** 2026-07-11

## System Overview

```text
┌─────────────────────────────────────────────────────────────┐
│                     Routing / Entry Layer                    │
│  `src/index.js` → `src/App.js` (BrowserRouter + Routes)      │
├──────────────────┬──────────────────┬───────────────────────┤
│   AuthGuard       │   Page Wrapper   │   AppLayout / Sidebar │
│ `src/components/  │  `src/App.js`    │ `src/components/      │
│  layout/AuthGuard.js`                │  layout/*`             │
└────────┬─────────┴────────┬─────────┴──────────┬────────────┘
         │                  │                     │
         ▼                  ▼                     ▼
┌─────────────────────────────────────────────────────────────┐
│                   React Context (state layer)                │
│  AuthContext · AppContext · FinanceContext · VaultContext ·  │
│  ThemeContext · ToastContext  — `src/context/*.js`            │
└────────┬───────────────────────────────────────┬─────────────┘
         │                                        │
         ▼                                        ▼
┌───────────────────────────┐      ┌──────────────────────────┐
│   Pages (route views)     │      │  Feature components       │
│  `src/pages/*.js`         │      │ `src/components/features/*`│
└────────┬───────────────────┘      └──────────┬────────────────┘
         │                                      │
         └───────────────┬──────────────────────┘
                          ▼
         ┌───────────────────────────────────────┐
         │   Data Access Layer                    │
         │  `src/lib/db.js` (Firestore CRUD +      │
         │   transactions), `src/lib/firebase.js`  │
         └───────────────────┬─────────────────────┘
                              ▼
         ┌───────────────────────────────────────┐
         │   Firebase (Auth, Firestore, Storage)  │
         │   External backend-as-a-service         │
         └───────────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| App shell / router | Defines routes, wraps protected routes with context providers | `src/App.js` |
| AuthGuard | Redirects unauthenticated users to `/login` | `src/components/layout/AuthGuard.js` |
| AppLayout / Sidebar / BottomNav | Page chrome, navigation, permission-based nav filtering | `src/components/layout/AppLayout.js`, `src/components/layout/Sidebar.js`, `src/components/layout/BottomNav.js` |
| AuthContext | Firebase auth session, profile impersonation ("dependent" view), permission derivation | `src/context/AuthContext.js` |
| FinanceContext | Real-time Firestore subscriptions for categories/accounts/transactions/assets/bills scoped to `activeUid` | `src/context/FinanceContext.js` |
| VaultContext | Estate/vault domain data (family access, legacy notes, life insurance, asset directory) | `src/context/VaultContext.js` |
| AppContext | App-wide non-finance state (see file for scope) | `src/context/AppContext.js` |
| ThemeContext | Light/dark theme state, persisted preference | `src/context/ThemeContext.js` |
| ToastContext | Global toast/notification dispatch | `src/context/ToastContext.js` |
| Data access layer | All Firestore reads/writes/transactions; single choke point for persistence | `src/lib/db.js` |
| Firebase init | Creates `auth`, `db`, `storage` singletons from hardcoded config | `src/lib/firebase.js` |
| Permissions | Pure functions deriving dependent-view page permissions | `src/lib/permissions.js` |
| Pages | Route-level views composing feature components | `src/pages/*.js` |
| Feature components | Domain UI (transactions, accounts, categories, vault, charts) | `src/components/features/**` |
| UI primitives | Radix-based design system atoms (button, dialog, input, select, etc.) | `src/components/ui/*.js` |

## Pattern Overview

**Overall:** Client-side single-page app (Create React App) using React Context for state management and Firebase (Firestore + Auth + Storage) directly as the backend — no separate API server. This is a "backend-as-a-service" architecture: components call `src/lib/db.js` functions which talk straight to Firestore.

**Key Characteristics:**
- No Redux/Zustand — all shared state lives in nested React Context providers (`AuthProvider`, `AppProvider`, `FinanceProvider`, `VaultProvider`, `ThemeProvider`, `ToastProvider`)
- Real-time data via Firestore `onSnapshot` listeners set up inside `useEffect` in context providers, not one-off fetches
- Route-level provider scoping: `FinanceProvider`/`VaultProvider` are mounted per-route in `src/App.js`, not globally, so contexts are only alive when their route is active
- "Impersonation" / dependent-profile switching pattern: `activeUid` in `AuthContext` can differ from `currentUser.uid`, and all data hooks (`FinanceContext`) key their queries off `activeUid` rather than `currentUser.uid`
- Firestore writes that touch multiple documents (e.g., transaction + account balance) use `runTransaction` for atomicity, centralized in `src/lib/db.js`

## Layers

**Routing/Entry Layer:**
- Purpose: Bootstraps React, mounts router, defines route table and per-route provider composition
- Location: `src/index.js`, `src/App.js`
- Contains: `BrowserRouter`, `Routes`, animated route transitions (`framer-motion`)
- Depends on: Context providers, layout components, pages
- Used by: Nothing above it — top-level

**Context/State Layer:**
- Purpose: Owns session state, permissions, and real-time domain data
- Location: `src/context/*.js`
- Contains: `createContext`/`useContext` providers, Firestore `onSnapshot` subscriptions
- Depends on: `src/lib/db.js`, `src/lib/firebase.js`, `src/lib/permissions.js`
- Used by: Pages and feature components via `useAuth()`, `useFinance()`, etc.

**Data Access Layer:**
- Purpose: All Firestore/Storage read/write operations, including multi-document transactions
- Location: `src/lib/db.js`, `src/lib/firebase.js`
- Contains: CRUD functions per collection (categories, accounts, transactions, assets, asset_history, recurring_bills, bill_payments), receipt upload to Storage
- Depends on: `firebase/firestore`, `firebase/storage` SDKs
- Used by: Context providers and some feature components directly

**Presentation Layer:**
- Purpose: Route views and domain UI
- Location: `src/pages/*.js`, `src/components/features/**`, `src/components/layout/*`, `src/components/ui/*`
- Contains: JSX components, Tailwind classes, Radix UI wrappers
- Depends on: Context hooks, `src/lib/utils.js`, `src/constants/categories.js`
- Used by: Router (`src/App.js`)

## Data Flow

### Primary Request Path (viewing a page)

1. `src/index.js` mounts `<App />` into `#root`
2. `src/App.js` renders `<BrowserRouter>` → `<AuthProvider>` → `<AppProvider>` → `<ToastProvider>` → `<AnimatedRoutes>`
3. Route matched; `<AuthGuard>` checks `currentUser` from `AuthContext` (`src/components/layout/AuthGuard.js:9`) — redirects to `/login` if absent
4. Route-scoped providers mount (e.g. `<FinanceProvider>`) which subscribe to Firestore via `onSnapshot` keyed on `activeUid` (`src/context/FinanceContext.js:29-150`)
5. Page component (`src/pages/Dashboard.js`, etc.) consumes `useFinance()`/`useAuth()` and renders feature components

### Write Flow (e.g., add transaction)

1. Feature component (`src/components/features/TransactionFlyout.js` / `AddTransactionPanel.js`) collects form input
2. Calls a function from `src/lib/db.js` (e.g. `addTransaction`)
3. `addTransaction` runs a Firestore `runTransaction` that reads the account balance, computes new balance, writes both the account update and the new transaction doc atomically (`src/lib/db.js:125-153`)
4. Active `onSnapshot` listeners in `FinanceContext` automatically receive the update and re-render subscribers — no manual refetch/dispatch needed

**State Management:**
- Global/shared state: React Context only, no external state library
- Real-time sync: Firestore listeners keep context state fresh; unsubscribe functions are cleaned up in `useEffect` return (`src/context/FinanceContext.js:142-150`)
- Local/ephemeral state: component-level `useState` in pages/features

## Key Abstractions

**Context Provider + Hook pair:**
- Purpose: Encapsulate a domain's state and expose it via a `useX()` hook
- Examples: `src/context/AuthContext.js` (`useAuth`), `src/context/FinanceContext.js` (`useFinance`), `src/context/VaultContext.js`
- Pattern: `createContext()` + provider component holding `useState`/`useEffect` + exported `useContext` wrapper

**Data access functions (`src/lib/db.js`):**
- Purpose: One function per Firestore operation, grouped by collection with comment-delimited sections
- Examples: `addTransaction`, `updateAccount`, `addAssetPriceHistory`, `addBillPayment`
- Pattern: Plain async functions taking primitive args/data objects, no class/service wrapper

**Permission derivation (`src/lib/permissions.js`):**
- Purpose: Single source of truth for dependent-view page permissions, fail-open by design (see `derivePermissions`, `src/lib/permissions.js:33-38`)
- Examples: consumed by `AuthContext`, `VaultContext`, `Sidebar`, `BottomNav`, `FamilyAccessList`

## Entry Points

**Browser app entry:**
- Location: `src/index.js`
- Triggers: Page load
- Responsibilities: React root creation, service worker registration, web vitals reporting

**Route table:**
- Location: `src/App.js`
- Triggers: URL navigation via `react-router-dom`
- Responsibilities: Maps paths to pages, wraps protected routes in `AuthGuard` + relevant context providers

## Architectural Constraints

- **Threading:** Single-threaded browser JS; no web workers observed
- **Global state:** Firebase SDK singletons (`auth`, `db`, `storage`) exported from `src/lib/firebase.js` are module-level and shared app-wide
- **Circular imports:** None observed between `context/`, `lib/`, and `components/`
- **Provider nesting order matters:** `FinanceProvider`/`VaultProvider` depend on `AuthContext` (`activeUid`) being available above them in the tree; routes that need finance data must be nested under both `AuthProvider` and `FinanceProvider` (`src/App.js:54-124`)
- **Secrets in source:** Firebase client config (API key, project id) is hardcoded in `src/lib/firebase.js:7-15` — this is a public client key by Firebase's design (protected by Firestore security rules, not secrecy), but no `.env` indirection is used

## Anti-Patterns

### Hardcoded Firebase config in source

**What happens:** `src/lib/firebase.js` embeds the Firebase project config directly as a JS object instead of reading from environment variables.
**Why it's wrong:** Makes it harder to run against different Firebase projects per environment (dev/staging/prod) and couples config changes to code changes/deploys.
**Do this instead:** Move values to `process.env.REACT_APP_*` variables loaded from `.env.local`, keep only fallback/documentation in source.

### Direct Firestore calls scattered outside `db.js`

**What happens:** Some contexts (`AuthContext.js`, `FinanceContext.js`) issue raw `onSnapshot`/`query`/`addDoc` calls directly rather than going through `src/lib/db.js`.
**Why it's wrong:** Splits the "data access layer" convention — some Firestore logic is centralized, some isn't, making it harder to find/change query logic consistently.
**Do this instead:** Move ad-hoc queries (e.g. `connectionRequests`, `accessLogs` in `AuthContext.js:99-129`) into `src/lib/db.js` alongside other collection functions.

## Error Handling

**Strategy:** Try/catch around async Firebase calls with `console.error` logging; no centralized error boundary or reporting service observed.

**Patterns:**
- Context effects wrap data loading in try/catch/finally, logging to console (`src/context/FinanceContext.js:50-137`)
- `ToastContext` (`src/context/ToastContext.js`) provides user-facing success/error notifications for feature actions

## Cross-Cutting Concerns

**Logging:** `console.error`/`console.log` only; no structured logging or remote error tracking service integrated.
**Validation:** Ad-hoc in form components; no shared schema validation library (e.g. zod/yup) detected in dependencies.
**Authentication:** Firebase Auth (email/password + Google OAuth) via `src/context/AuthContext.js`; session state gates routing through `AuthGuard`.

---

*Architecture analysis: 2026-07-11*
</content>
