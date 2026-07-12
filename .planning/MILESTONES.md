# Milestones

## v0.5 Testing & Hardening (Shipped: 2026-07-12)

**Phases completed:** 4 phases, 13 plans, 25 tasks

**Key accomplishments:**

- Added `src/components/features/AccountManager.test.js` (13 tests) covering add/edit/delete accounts, balance adjustment, and the full optimistic-delete-with-undo lifecycle — including a corrected regression guard proving the component's `setTimeout` cannot be canceled by unmounting.
- Added `src/components/features/TransactionFlyout.test.js` (10 tests) covering add-mode, edit-mode, the income/expense auto-category-selection toggle, the plain-text receiptUrl field, and the duplicate-recurring-bill warning dialog (Proceed/Cancel branches) — zero production code changes.
- Added `src/components/features/AddAssetFlyout.test.js` (9 tests) covering add-mode's single-vs-double `addAssetPriceHistory` branching, ticker uppercasing, edit-mode pre-fill + the history-dedup guard, the looser edit-mode submit guard, and the current inline failure-path error — zero production code changes.
- 8 new Jest/RTL tests for CategoryManager.js covering category add (expense/income hardcoded color/icon defaults), submit-disabled gating, add-failure inline error, empty state, and the full 3-case optimistic-delete-with-undo fake-timer lifecycle — including the RESEARCH.md-corrected unmount case where deleteCategory still fires after the component unmounts
- All 5 catch-block sites across AccountManager.js and CategoryManager.js converted from inline setError/silent-console to addToast, closing ERR-01's silent balance-adjustment bug and this pair's share of ERR-02.
- Converted the 3 remaining inline-`setError` catch blocks (TransactionFlyout, AddAssetFlyout, UpdatePriceModal) to `addToast`, closing this trio's share of ERR-02, and created UpdatePriceModal's first-ever test file.
- Converted Settings.js's 3 native alert() error calls and 1 silent logout catch to addToast, closing the phase's clearest Information Disclosure fix and adding the page's first-ever test coverage
- New global React ErrorBoundary class component (getDerivedStateFromError/componentDidCatch) wraps `<AnimatedRoutes />` in App.js, replacing the app's previous "uncaught render error blanks the whole screen" failure mode with a recoverable fallback screen — human-verified in dark mode via real-browser confirmation, closing ERR-03 and Phase 11.
- Converted Login.js's and Register.js's 4 auth catch blocks (login, googleSignIn x2, register) from raw-`err.message`-leaking inline `setError` to `addToast`, closing the last gap 11-VERIFICATION.md found in Phase 11's ERR-02 scope.
- First Firestore emulator/`@firebase/rules-unit-testing` infrastructure in the project — 14 passing tests (1 smoke + 9 `connectionRequests` field-scoped write-splitting cases + 4 `isOwner`/`isFamilyMember` baseline cases), run via `npm run test:rules`, fully isolated from the existing 24-suite/168-test CRA/jsdom suite.
- Closed the last gap RESEARCH.md's CRITICAL FINDING identified: `accessLogs`'s `create` rule had zero field-shape validation. Added a `hasOnly(['ownerUid', 'dependentEmail', 'timestamp'])` clause matching the sole production writer's exact shape, verified locally against the emulator (19/19 passing), then deployed to the live `personal-finance-tool-3f441` project after direct user confirmation of the exact diff. This is the final plan of Phase 12 and of the entire v0.5 "Testing & Hardening" milestone.

---

## v0.4 Legacy & Wealth Management (Shipped: 2026-07-11)

**Phases completed:** 3 phases, 6 plans, 13 tasks

**Key accomplishments:**

- Shared dashboard/bills/portfolio/transactions permission vocabulary in `src/lib/permissions.js`, wired into AuthContext/VaultContext, and consumed by Sidebar.js + BottomNav.js to hide nav items per-dependent — plus a fixed, meaningful App.test.js smoke test.
- Field-scoped `firestore.rules` update rule on `connectionRequests` — owner writes `permissions`+`updatedAt` only, dependent writes `status`+`updatedAt` only, each rejected from the other's field — deployed and manually verified live against the production Firebase project.
- Component-level Access Restricted gating on Dashboard.js (whole-page + TransactionList section) closes the direct-URL-navigation gap, plus a self-guarding, session-dismissible Legacy Checkup banner reused from the Upcoming Bills card idiom.
- Expandable chevron disclosure in FamilyAccessList.js revealing 4 auto-save Switch toggles (Dashboard/Bills/Portfolio/Transactions) per accepted dependent, wired as the first real caller of VaultContext.updatePermissions with error-toast handling on write failure.
- Closed the direct-URL-navigation Information Disclosure gap on Bills.js and Portfolio.js using the same AccessRestricted component pattern plan 08-03 built for Dashboard, and completed the Legacy Checkup banner's second required placement by rendering it above Vault.js's tab list.
- Extended live to also support editing permissions on pending (not just accepted) invites and choosing permissions at invite-creation time, plus a reusable delete-confirmation modal on the Family Access removal flow — both added during post-ship manual testing in the same session.

**Known deferred items:** 4 pre-existing UAT gaps in Phases 01-04 (predate this milestone); Phase 6 has no formal VERIFICATION.md; Phase 7 was built and verified via UAT/security review rather than the formal PLAN/VERIFICATION pipeline. See `.planning/milestones/v0.4-ROADMAP.md` for details.

---
