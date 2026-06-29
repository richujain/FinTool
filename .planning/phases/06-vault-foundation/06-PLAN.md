# Phase 6: The Vault Foundation

This phase establishes the core UI and database schema for the new "Vault" feature, allowing users to track life insurance policies and save secure legacy notes.

## User Review Required
> [!IMPORTANT]
> **Storage Security Rules**
> This phase includes allowing users to upload PDF documents to Firebase Storage. Please ensure your Firebase Storage rules are updated to allow authenticated users to read and write only to their own directory, e.g., `match /users/{userId}/policies/{allPaths=**} { allow read, write: if request.auth != null && request.auth.uid == userId; }`

## Proposed Changes

### Configuration & Routing
#### [MODIFY] [src/App.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/App.js)
- Add a new protected route `/vault` wrapped with `AuthGuard`, `FinanceProvider`, `VaultProvider`, and `AppLayout`.

#### [MODIFY] [src/components/layout/Sidebar.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/components/layout/Sidebar.js) & [src/components/layout/BottomNav.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/components/layout/BottomNav.js)
- Add a navigation link with a suitable icon (e.g., `Shield` or `Lock` from `lucide-react`) for the Vault page.

### Global State & Firebase Integration
#### [NEW] [src/context/VaultContext.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/context/VaultContext.js)
- Create a context provider to manage Firestore connections for two new collections: `policies` and `legacyNotes`.
- Expose methods: `addPolicy`, `updatePolicy`, `deletePolicy`, `uploadPolicyDocument`, and corresponding CRUD for notes.

### UI Components (Pages & Features)
#### [NEW] [src/pages/Vault.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/pages/Vault.js)
- A dashboard specifically for Vault items. It will use Tabs (`shadcn` style or basic state) to switch between **Life Insurance**, **Legacy Notes**, and **Asset Summary**.

#### [NEW] [src/components/features/Vault/LifeInsuranceList.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/components/features/Vault/LifeInsuranceList.js)
- UI to display current policies.
- Form (perhaps a Slide-over Sheet or Dialog) to add a new policy (Provider, Policy Number, Coverage Amount, Premium, Beneficiary).
- File upload input to upload PDF documents to Firebase Storage.

#### [NEW] [src/components/features/Vault/LegacyNotesList.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/components/features/Vault/LegacyNotesList.js)
- A section to add and view secure notes (e.g., location of a will, safe combinations).
- Includes prominent UI warning: "Do not store plaintext bank passwords or SSNs here."

#### [NEW] [src/components/features/Vault/AssetDirectory.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/components/features/Vault/AssetDirectory.js)
- A read-only summary component that pulls existing account balances from `FinanceContext` and displays a high-level overview of total estate value, setting the stage for Phase 8 when dependents will view this.

## Verification Plan

### Automated Tests
- Validate that the app compiles cleanly with the new `VaultContext` and routes.

### Manual Verification
- Navigate to `/vault` and ensure the UI renders correctly.
- Add a test Life Insurance policy and upload a dummy PDF to verify Firebase Storage and Firestore integration.
- Add a Legacy Note and verify it persists securely to Firestore.
