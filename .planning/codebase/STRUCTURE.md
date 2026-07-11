# Codebase Structure

**Analysis Date:** 2026-07-11

## Directory Layout

```
FinTool/
├── public/                 # CRA static assets (index.html, manifest, icons)
│   └── assets/              # Additional static assets
├── src/
│   ├── components/
│   │   ├── ui/               # Radix-based design-system primitives (button, dialog, input, etc.)
│   │   ├── layout/            # App chrome: AppLayout, AuthGuard, Sidebar, BottomNav
│   │   └── features/          # Domain feature components
│   │       ├── charts/          # Recharts-based chart components
│   │       └── Vault/            # Estate/vault domain components
│   ├── context/               # React Context providers (Auth, Finance, Vault, Theme, Toast, App)
│   ├── lib/                   # Firebase init, data access layer, utils
│   ├── pages/                  # Route-level view components
│   ├── constants/               # Static domain constants (categories)
│   ├── utils/                    # Misc utilities (storage helpers)
│   ├── App.js                    # Route table + provider composition
│   └── index.js                  # React root / app bootstrap
├── .planning/                # GSD planning artifacts (not app code)
└── package.json               # CRA (react-scripts) app, Firebase + Radix + Tailwind stack
```

## Directory Purposes

**`src/components/ui/`:**
- Purpose: Low-level, reusable UI primitives with no domain knowledge
- Contains: `button.js`, `card.js`, `dialog.js`, `input.js`, `label.js`, `select.js`, `sheet.js`, `switch.js`, `confirm-modal.js`, `animated-counter.js`
- Key files: `src/components/ui/dialog.js` (Radix Dialog wrapper), `src/components/ui/confirm-modal.js` (+ test)

**`src/components/layout/`:**
- Purpose: App-wide chrome and route protection, not tied to a single domain feature
- Contains: `AppLayout.js`, `AuthGuard.js`, `Sidebar.js`, `BottomNav.js` (+ tests for `Sidebar`, `BottomNav`)

**`src/components/features/`:**
- Purpose: Domain-specific feature UI (transactions, accounts, categories, assets)
- Contains: `AccountManager.js`, `AddAssetFlyout.js`, `AddTransactionPanel.js`, `AssetDetailsModal.js`, `CategoryManager.js`, `TransactionFlyout.js`, `TransactionList.js`, `UpdatePriceModal.js`, `AccessRestricted.js`, `LegacyCheckupBanner.js`
- Subdirectories: `charts/` (Recharts components: `CategoryDonutChart.js`, `IncomeExpenseBarChart.js`, `PortfolioTrendChart.js`, `SavingsLineChart.js`, `EmptyChartState.js`), `Vault/` (`AssetDirectory.js`, `FamilyAccessList.js`, `LegacyNotesList.js`, `LifeInsuranceList.js`)

**`src/context/`:**
- Purpose: Shared/global state via React Context, one file per domain
- Contains: `AuthContext.js`, `AppContext.js`, `FinanceContext.js`, `VaultContext.js`, `ThemeContext.js`, `ToastContext.js`

**`src/lib/`:**
- Purpose: Non-UI logic — Firebase setup, data access, and pure helper functions
- Contains: `firebase.js` (SDK init), `db.js` (all Firestore CRUD/transactions), `permissions.js` (+ test), `dateUtils.js`, `exportUtils.js`, `utils.js`

**`src/pages/`:**
- Purpose: One component per route, composed from feature components
- Contains: `Dashboard.js` (+test), `Portfolio.js` (+test), `Bills.js` (+test), `Reports.js`, `Vault.js` (+test), `Settings.js`, `Login.js`, `Register.js`

**`src/constants/`:**
- Purpose: Static domain lookup data
- Contains: `categories.js`

**`src/utils/`:**
- Purpose: Generic helpers separate from `lib/` (browser storage helpers)
- Contains: `storage.js`

## Key File Locations

**Entry Points:**
- `src/index.js`: React root creation, mounts `<App />`
- `src/App.js`: Route table, provider nesting per route

**Configuration:**
- `package.json`: CRA scripts (`start`, `build`, `test`, `eject`), dependencies
- `src/lib/firebase.js`: Firebase project config and SDK singleton exports
- `tailwind.config.js` / `postcss.config.js` (if present at root): Tailwind/PostCSS setup

**Core Logic:**
- `src/lib/db.js`: All Firestore reads/writes/transactions, the data access layer
- `src/context/FinanceContext.js`: Real-time subscription orchestration for finance domain
- `src/context/AuthContext.js`: Auth session + profile impersonation + permission derivation
- `src/lib/permissions.js`: Permission vocabulary and derivation logic

**Testing:**
- Co-located `*.test.js` files next to the component/module they test (e.g. `src/pages/Dashboard.test.js`, `src/lib/permissions.test.js`, `src/components/layout/Sidebar.test.js`)
- `src/setupTests.js`: Jest/RTL setup (imported by CRA test runner)

## Naming Conventions

**Files:**
- Components: PascalCase matching the exported component name (`TransactionFlyout.js`, `AccountManager.js`)
- UI primitives: lowercase-with-hyphens matching shadcn/ui convention (`confirm-modal.js`, `animated-counter.js`)
- Context files: PascalCase + `Context` suffix (`FinanceContext.js`, `AuthContext.js`)
- Utility/lib modules: camelCase (`dateUtils.js`, `exportUtils.js`, `permissions.js`)
- Tests: same name as file under test + `.test.js` suffix, co-located in the same directory

**Directories:**
- Domain groupings under `components/features/` are lowercase (`charts/`) except `Vault/` which is capitalized — inconsistent casing observed, follow existing convention within each subtree rather than introducing a third style

## Where to Add New Code

**New Feature (page + domain logic):**
- Page component: `src/pages/<FeatureName>.js`
- Feature UI: `src/components/features/<FeatureName>.js` or a new subdirectory under `src/components/features/` if it has multiple sub-components (mirror `Vault/` or `charts/`)
- Data access functions: add to `src/lib/db.js` under a new comment-delimited section (see existing `// ----------------------\n// Section Name\n// ----------------------` pattern)
- Shared state: new Context in `src/context/<Feature>Context.js` following the `createContext` + `useX()` hook pattern, mounted per-route in `src/App.js` if it should be scoped, or globally if app-wide

**New UI Primitive:**
- `src/components/ui/<primitive-name>.js`, following Radix + `class-variance-authority`/`clsx`/`tailwind-merge` patterns already used in `src/components/ui/button.js`

**New Route:**
- Add page to `src/pages/`, register `<Route>` in `src/App.js`, wrap with `<AuthGuard>` and whichever context providers (`FinanceProvider`, `VaultProvider`) the page needs

**Utilities:**
- Pure helpers with no Firebase dependency: `src/lib/utils.js` or `src/utils/`
- Firebase-dependent helpers: `src/lib/db.js`

## Special Directories

**`public/`:**
- Purpose: CRA static assets served as-is (favicon, manifest, index.html)
- Generated: No (hand-maintained CRA scaffold)
- Committed: Yes

**`.planning/`:**
- Purpose: GSD workflow planning artifacts (phases, plans, codebase docs) — not application source
- Generated: Partially (by GSD tooling)
- Committed: Yes (per repo convention)

**`node_modules/`:**
- Purpose: Installed dependencies
- Generated: Yes
- Committed: No

---

*Structure analysis: 2026-07-11*
</content>
