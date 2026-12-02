import { assertLeadTransition, normalizePhone, shouldMergeInto, visaFromStudyLevel } from './lead';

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
  it('enforces the status flow', () => {
    expect(() => assertLeadTransition('NEW', 'CONTACTED')).not.toThrow();
    expect(() => assertLeadTransition('NEW', 'CLOSED')).not.toThrow();
    expect(() => assertLeadTransition('NEW', 'CONVERTED')).toThrow('Cannot change');
    expect(() => assertLeadTransition('CLOSED', 'NEW')).toThrow();
  });
  it('merges only open leads within 7 days', () => {
    const now = new Date('2026-12-10T00:00:00Z');
    expect(shouldMergeInto({ status: 'NEW', lastInterestAt: new Date('2026-12-04T00:00:00Z') }, now)).toBe(true);
    expect(shouldMergeInto({ status: 'CONTACTED', lastInterestAt: new Date('2026-12-02T23:00:00Z') }, now)).toBe(false);
    expect(shouldMergeInto({ status: 'CLOSED', lastInterestAt: new Date('2026-12-09T00:00:00Z') }, now)).toBe(false);
    expect(shouldMergeInto(null, now)).toBe(false);
  });
});
