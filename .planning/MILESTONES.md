# Milestones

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
