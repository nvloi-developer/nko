import { describe, expect, it } from 'vitest';
import { dueInfo, interestLabel, needsDate, needsReason, sourceKey } from './lead-admin';

describe('lead admin helpers', () => {
  it('due line: late, overdue days, today', () => {
    expect(dueInfo({ flags: ['LATE'], nextContactAt: null }, '2026-12-05')).toEqual({ kind: 'late' });
    expect(dueInfo({ flags: ['OVERDUE'], nextContactAt: '2026-12-03T00:00:00.000Z' }, '2026-12-05')).toEqual({ kind: 'overdue', days: 2 });
    expect(dueInfo({ flags: [], nextContactAt: '2026-12-05T00:00:00.000Z' }, '2026-12-05')).toEqual({ kind: 'today' });
    expect(dueInfo({ flags: [], nextContactAt: '2026-12-09T00:00:00.000Z' }, '2026-12-05')).toBeNull();
  });
  it('status rules and labels', () => {
    expect(needsDate('CONSIDERING') && needsDate('NURTURE') && !needsDate('CONSULTED')).toBe(true);
    expect(needsReason('LOST')).toBe(true);
    expect(sourceKey('SCHOOL_DETAIL')).toBe('WEBSITE');
    expect(sourceKey('HOTLINE')).toBe('HOTLINE');
    expect(interestLabel({ schoolName: 'Yonsei', packageName: null })).toBe('Yonsei');
    expect(interestLabel({ schoolName: null, packageName: null, postTitle: 'Visa D-4' })).toBe('“Visa D-4”');
    expect(interestLabel(null)).toBeNull();
  });
});
