import { mergePermissions, derivePermissions, DEFAULT_PERMISSIONS } from './permissions';

describe('mergePermissions', () => {
  test('mergePermissions(undefined) returns all-true defaults', () => {
    expect(mergePermissions(undefined)).toEqual({
      dashboard: true,
      bills: true,
      portfolio: true,
      transactions: true,
    });
  });

  test('mergePermissions({ bills: false }) only overrides the given key', () => {
    expect(mergePermissions({ bills: false })).toEqual({
      dashboard: true,
      bills: false,
      portfolio: true,
      transactions: true,
    });
  });
});

describe('derivePermissions', () => {
  test('derivePermissions(null, false) returns all-true defaults (owner always has full access)', () => {
    expect(derivePermissions(null, false)).toEqual(DEFAULT_PERMISSIONS);
  });

  test('derivePermissions({ permissions: { portfolio: false } }, true) merges defaults with the override', () => {
    expect(derivePermissions({ permissions: { portfolio: false } }, true)).toEqual({
      dashboard: true,
      bills: true,
      portfolio: false,
      transactions: true,
    });
  });

  test('derivePermissions(undefined, true) fails open to all-true defaults', () => {
    expect(derivePermissions(undefined, true)).toEqual(DEFAULT_PERMISSIONS);
  });
});
