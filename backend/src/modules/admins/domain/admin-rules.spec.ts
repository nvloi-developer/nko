import { assertAdminChangeAllowed, assertPasswordPolicy } from './admin-rules';

describe('admin rules', () => {
  const superA = { id: 'a', role: 'super_admin' as const, isLocked: false };
  it('blocks locking or demoting yourself', () => {
    expect(() => assertAdminChangeAllowed('a', superA, { role: 'super_admin', isLocked: true }, 2)).toThrow('own account');
    expect(() => assertAdminChangeAllowed('a', superA, { role: 'admin', isLocked: false }, 2)).toThrow('own account');
  });
  it('keeps at least one active super admin', () => {
    expect(() => assertAdminChangeAllowed('b', superA, { role: 'admin', isLocked: false }, 1)).toThrow('At least one');
    expect(() => assertAdminChangeAllowed('b', superA, { role: 'admin', isLocked: false }, 2)).not.toThrow();
  });
  it('allows normal edits', () => {
    expect(() => assertAdminChangeAllowed('a', { id: 'c', role: 'admin', isLocked: false }, { role: 'admin', isLocked: true }, 1)).not.toThrow();
  });
  it('checks password policy', () => {
    expect(() => assertPasswordPolicy('abc12345')).not.toThrow();
    expect(() => assertPasswordPolicy('abcdefgh')).toThrow();
  });
});
