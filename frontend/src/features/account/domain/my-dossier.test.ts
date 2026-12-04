import { describe, expect, it } from 'vitest';
import { defaultDossier, phaseBar, studentSteps, type MyStep } from './my-dossier';

const s = (id: string, phase: MyStep['phase'], extra: Partial<MyStep> = {}): MyStep => ({ id, name: id, phase, kind: 'NORMAL', branchGroup: null, isSetback: false, ...extra });
const steps = [
  s('a', 'A'), s('b', 'B'), s('ok', 'E', { branchGroup: 'res' }), s('no', 'E', { branchGroup: 'res', isSetback: true }), s('done', 'G', { kind: 'SUCCESS_END' }), s('fail', 'G', { kind: 'FAIL_END' }),
];

describe('studentSteps', () => {
  it('hides failed end and off-path branch members, marks done / current', () => {
    expect(studentSteps(steps, 'b').map((x) => `${x.step.id}:${x.state}`)).toEqual(['a:done', 'b:cur', 'ok:', 'done:']);
  });
  it('still shows the current step when it is off the main path', () => {
    expect(studentSteps(steps, 'no').map((x) => x.step.id)).toContain('no');
  });
});

describe('phaseBar', () => {
  it('marks earlier phases done and the current one', () => {
    expect(phaseBar(steps, 'B').map((x) => x.state)).toEqual(['d', 'c', '', '']);
  });
});

describe('defaultDossier', () => {
  it('prefers an open dossier', () => {
    const base = { code: '', track: 'STUDY_FROM_VN' as const, studyLevel: 'BACHELOR' as const, withdrawnAt: null, statusName: '', createdAt: '' };
    expect(defaultDossier([{ ...base, id: '1', closedAt: '2026-01-01' }, { ...base, id: '2', closedAt: null }])?.id).toBe('2');
  });
});
