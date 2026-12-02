import { normalizePermissionSet } from './permission-set';

describe('normalizePermissionSet', () => {
  it('adds read when a write action is granted', () => {
    expect(normalizePermissionSet(['lead:export'])).toEqual(['lead:read', 'lead:export']);
  });
  it('keeps matrix order and dedupes', () => {
    expect(normalizePermissionSet(['school:update', 'dashboard:read', 'school:read'])).toEqual([
      'dashboard:read', 'school:read', 'school:update',
    ]);
  });
  it('rejects unknown or super-admin-only codes', () => {
    expect(() => normalizePermissionSet(['admin:read'])).toThrow('Unknown permissions');
  });
});
