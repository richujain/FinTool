# Roadmap

**[my-app] FinanceFlow — PWA Personal Finance Tracker**

## Milestones

- 🚧 **v0.4 Legacy & Wealth Management** — Phases 6-8 (Current)
- ✅ **v0.3 Full App & PWA Polish** — Phases 3-5 (shipped 2026-06-26)
- ✅ **v0.2 Core Finance Engine** — Phases 1-2 (shipped 2026-06-26)

## Phases

### Phase 6: The Vault Foundation (In Progress)

Build the foundational UI and Firebase schemas for the Legacy Vault.

- Define Firestore collections for `policies` and `legacyNotes`.
- Create UI for adding/editing Life Insurance policies (Policy Number, Coverage, Premium).
- Create UI for adding secure Legacy Notes with strict privacy warnings.
- Integrate Firebase Storage for uploading Policy PDFs.

### Phase 7: Emergency Delegated Access (Pending)

Implement the connection request system for dependents.

- Create `connectionRequests` Firestore collection.
- Build UI for parents to invite a child via email address.
- Build UI for dependents to view and accept pending connection requests upon login.
- Update Firebase Security Rules to allow read-access to linked accounts.

### Phase 8: Dependent Read-Only Views & Polish (Pending)

Finalize the child's viewing experience and add long-term retention tools.

- Build the read-only Vault view for the child (showing aggregated Asset Directory, Policies, and Notes).
- Ensure dependents cannot view or edit daily transactional data (strict UI and DB guarding).
- Implement a "Legacy Checkup" reminder banner for parents to review outdated info yearly.

**Plans:** 5/5 plans complete
Plans:
**Wave 1**

- [x] 08-01-PLAN.md — Permission model data layer + nav filtering (Sidebar/BottomNav)
- [x] 08-02-PLAN.md — Firestore rules: field-scoped connectionRequests permission writes

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 08-03-PLAN.md — Dashboard page/section gating + Legacy Checkup banner
- [x] 08-04-PLAN.md — Family Access per-page permission toggle UI

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 08-05-PLAN.md — Bills/Portfolio gating + Vault page Legacy Checkup banner

<details>
<summary>✅ v0.3 Full App & PWA Polish (Phase 3-5) — SHIPPED 2026-06-26</summary>
(Archived. See `.planning/milestones/v0.3-ROADMAP.md` for details)
</details>

<details>
<summary>✅ v0.2 Core Finance Engine (Phase 1-2) — SHIPPED 2026-06-26</summary>
(Archived. See `.planning/milestones/v0.2-ROADMAP.md` for details)
</details>
