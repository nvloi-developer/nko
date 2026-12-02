import { auditDiff } from './audit-diff';

describe('auditDiff', () => {
  it('keeps changed fields only', () => {
    expect(auditDiff({ a: 1, b: 2 }, { a: 1, b: 3 })).toEqual({ before: { b: 2 }, after: { b: 3 } });
  });
  it('strips sensitive keys', () => {
    expect(auditDiff(null, { email: 'x', password: 'p' })).toEqual({ before: null, after: { email: 'x' } });
  });
  it('returns null when nothing changed', () => expect(auditDiff({ a: 1 }, { a: 1 })).toBeNull());
});
