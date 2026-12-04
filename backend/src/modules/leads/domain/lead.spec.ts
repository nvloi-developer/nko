import { leadFlags, normalizePhone, resolveLeadStatusChange, shouldMergeInto, visaFromStudyLevel } from './lead';

describe('lead domain', () => {
  it('derives visa from study level', () => {
    expect(visaFromStudyLevel('LANGUAGE')).toBe('D4');
    expect(visaFromStudyLevel('MASTER')).toBe('D2');
  });
  it('normalises VN and KR phones to E.164', () => {
    expect(normalizePhone('0912 345 678')).toBe('+84912345678');
    expect(normalizePhone('+82 10-1234-5678')).toBe('+821012345678');
    expect(() => normalizePhone('123')).toThrow('Invalid phone');
  });
  it('allows free moves but asks for a date or reason where needed', () => {
    expect(resolveLeadStatusChange({ to: 'CONSULTED' })).toEqual({ status: 'CONSULTED', lostReason: null });
    expect(() => resolveLeadStatusChange({ to: 'CONSIDERING' })).toThrow('follow-up date');
    expect(() => resolveLeadStatusChange({ to: 'NURTURE', nextContactAt: null })).toThrow('follow-up date');
    const d = new Date('2027-01-15T00:00:00Z');
    expect(resolveLeadStatusChange({ to: 'NURTURE', nextContactAt: d })).toEqual({ status: 'NURTURE', nextContactAt: d, lostReason: null });
    expect(() => resolveLeadStatusChange({ to: 'LOST', lostReason: '  ' })).toThrow('reason');
    expect(resolveLeadStatusChange({ to: 'LOST', lostReason: 'Không đủ tài chính' }).lostReason).toBe('Không đủ tài chính');
    expect(() => resolveLeadStatusChange({ to: 'CONVERTED' })).toThrow('Tạo hồ sơ');
  });
  it('merges only open leads within 7 days', () => {
    const now = new Date('2026-12-10T00:00:00Z');
    expect(shouldMergeInto({ status: 'NEW', lastInterestAt: new Date('2026-12-04T00:00:00Z') }, now)).toBe(true);
    expect(shouldMergeInto({ status: 'CONSIDERING', lastInterestAt: new Date('2026-12-09T00:00:00Z') }, now)).toBe(true);
    expect(shouldMergeInto({ status: 'CONTACTING', lastInterestAt: new Date('2026-12-02T23:00:00Z') }, now)).toBe(false);
    expect(shouldMergeInto({ status: 'LOST', lastInterestAt: new Date('2026-12-09T00:00:00Z') }, now)).toBe(false);
    expect(shouldMergeInto({ status: 'CONVERTED', lastInterestAt: new Date('2026-12-09T00:00:00Z') }, now)).toBe(false);
    expect(shouldMergeInto(null, now)).toBe(false);
  });
  it('flags late new leads and overdue follow-ups', () => {
    const now = new Date('2026-12-05T10:00:00Z');
    const today = new Date('2026-12-05T00:00:00Z');
    expect(leadFlags({ status: 'NEW', createdAt: new Date('2026-12-04T09:00:00Z'), nextContactAt: null }, now, today)).toEqual(['LATE']);
    expect(leadFlags({ status: 'NEW', createdAt: new Date('2026-12-04T11:00:00Z'), nextContactAt: null }, now, today)).toEqual([]);
    expect(leadFlags({ status: 'CONSIDERING', createdAt: now, nextContactAt: new Date('2026-12-04T00:00:00Z') }, now, today)).toEqual(['OVERDUE']);
    expect(leadFlags({ status: 'CONSIDERING', createdAt: now, nextContactAt: today }, now, today)).toEqual([]);
    expect(leadFlags({ status: 'LOST', createdAt: now, nextContactAt: new Date('2026-12-01T00:00:00Z') }, now, today)).toEqual([]);
  });
});
