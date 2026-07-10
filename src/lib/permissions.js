// Single source of truth for the 4-page dependent-permission vocabulary.
// Every consumer (AuthContext, VaultContext, Sidebar, BottomNav, FamilyAccessList)
// imports from here rather than retyping the key list.

export const PERMISSION_KEYS = ['dashboard', 'bills', 'portfolio', 'transactions'];

export const PAGE_LABELS = {
  dashboard: 'Dashboard',
  bills: 'Bills',
  portfolio: 'Portfolio',
  transactions: 'Transactions',
};

export const DEFAULT_PERMISSIONS = {
  dashboard: true,
  bills: true,
  portfolio: true,
  transactions: true,
};

// Merge a raw (possibly partial/undefined) permissions object over the
// all-true defaults. Guarantees a pre-Phase-8 connectionRequests doc with no
// `permissions` field at all still evaluates to full access (D-04).
export function mergePermissions(rawPermissions) {
  return { ...DEFAULT_PERMISSIONS, ...(rawPermissions || {}) };
}

// Derive the effective permissions object for the active session.
// The owner viewing their own data (isReadOnly falsy) always has full
// access, regardless of any connection object. A dependent session
// (isReadOnly truthy) fails open to full-access defaults when no matching
// connection is found yet (per D-04 — fail open, not fail closed).
export function derivePermissions(activeConnection, isReadOnly) {
  if (!isReadOnly) {
    return { ...DEFAULT_PERMISSIONS };
  }
  return mergePermissions(activeConnection?.permissions);
}
