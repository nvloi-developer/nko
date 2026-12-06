import { describe, expect, it } from 'vitest';
import { formatIntake, isBackward, nextStatus, progressOf, renderTemplate, stepStates, trackStatuses, type DossierStatus } from './dossier-admin';

const st = (id: string, sortOrder: number, o: Partial<DossierStatus> = {}): DossierStatus => ({
  id, name: id, phase: 'A', sortOrder, forVn: true, forKr: true, requiresCall: false, emailEnabled: true, emailSubject: '', emailBody: '',
  kind: 'NORMAL', branchGroup: null, marksPaid: false, isSetback: false, isHidden: false, guidePostId: null, usedCount: 0, ...o,
});
const ALL = [
  st('a', 1), st('b', 2), st('ok', 3, { branchGroup: 'R' }), st('cond', 4, { branchGroup: 'R' }), st('no', 5, { branchGroup: 'R', isSetback: true }),
  st('visa', 6, { forKr: false }), st('change', 7, { forVn: false }), st('done', 8, { kind: 'SUCCESS_END' }), st('fail', 9, { kind: 'FAIL_END' }),
];

describe('dossier status flow (mirror of backend)', () => {
  it('track lists differ by track', () => {
    expect(trackStatuses(ALL, 'STUDY_FROM_VN').map((s) => s.id)).toContain('visa');
    expect(trackStatuses(ALL, 'MAJOR_IN_KR').map((s) => s.id)).toContain('change');
  });
  it('next step skips branch siblings and failed ends', () => {
    const vn = trackStatuses(ALL, 'STUDY_FROM_VN');
    expect(nextStatus(vn, ALL[1])?.id).toBe('ok');
    expect(nextStatus(vn, ALL[2])?.id).toBe('visa');
    expect(nextStatus(vn, ALL[7])).toBeNull();
    expect(isBackward(vn, ALL[5], ALL[0])).toBe(true);
  });
  it('step states strike through branches not taken', () => {
    const vn = trackStatuses(ALL, 'STUDY_FROM_VN');
    const s = stepStates(vn, 'visa', new Set(['a', 'b', 'cond', 'visa']));
    expect(s.get('b')).toBe('done');
    expect(s.get('ok')).toBe('skip');
    expect(s.get('cond')).toBe('done');
    expect(s.get('visa')).toBe('cur');
    expect(stepStates(vn, 'ok', new Set()).get('no')).toBe('skip');
  });
  it('mini progress uses the main path', () => {
    expect(progressOf(ALL, 'STUDY_FROM_VN', 'no')).toEqual({ index: 3, total: 5 });
  });
  it('intake and templates', () => {
    expect(formatIntake(2027, 'MARCH')).toBe('03/2027');
    expect(renderTemplate('Chào {ten_hoc_vien} {x}', { ten_hoc_vien: 'Lan' })).toBe('Chào Lan {x}');
  });
});
