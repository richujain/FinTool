# Requirements: v0.4 Legacy & Life Insurance (The "Vault")

## Core User Stories

### 1. Life Insurance Tracking
- **As a user**, I want to add my life insurance policies (Provider, Policy Number, Coverage, Type, Premium) so that all my policies are tracked in one place.
- **As a user**, I want to assign beneficiaries to my policies so that it's clear who receives the payouts.
- **As a user**, I want to upload PDF copies of my policies to Firebase Storage so that physical copies aren't the only source of truth.

### 2. Legacy Notes & Estate Planning
- **As a user**, I want to leave secure notes (instructions, lawyer contacts, safe locations) for my dependents.
- **As a user**, I want to see a summarized "Asset Directory" view that aggregates my bank accounts, investments, and insurance policies to understand my total estate value.

### 3. Emergency Delegated Access (Option B)
- **As a parent (Account Owner)**, I want to invite my child (or dependent) by entering their email address.
- **As a dependent**, when I create an account and log in, I want to see a pending connection request from the parent.
- **As a dependent**, once the connection is established, I want to have a read-only view of the parent's "Vault" (Insurance, Notes, Asset Directory) without being able to edit or view daily transactional data unless explicitly permitted.

## Technical Constraints & Security
- **Data Privacy:** Users must be explicitly warned against storing plaintext passwords or SSNs in the Legacy Notes.
- **Access Control:** Firebase Security Rules must be updated to allow read access to the Vault collection for verified dependent UIDs.
- **Stale Data Prevention:** The app should implement a yearly "Legacy Checkup" reminder.
