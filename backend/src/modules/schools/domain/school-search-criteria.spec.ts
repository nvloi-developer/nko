import { buildSchoolSearchCriteria, isEmptySearch, programMatches, ProgramFacts } from './school-search-criteria';

const base = { page: 1, pageSize: 12, locale: 'vi' as const };
const program = (o: Partial<ProgramFacts>): ProgramFacts => ({
  level: 'BACHELOR', programType: 'MAJOR', majorId: 'm1', annualTuitionKrw: 6_000_000, topikMin: 3, isActive: true, ...o,
});

describe('buildSchoolSearchCriteria', () => {
  it('maps "Sau ĐH" to MASTER + DOCTOR', () => {
    const c = buildSchoolSearchCriteria({ ...base, levels: ['POSTGRADUATE', 'LANGUAGE'] });
    expect(c.program.levels).toEqual(['MASTER', 'DOCTOR', 'LANGUAGE']);
    expect(c.hasProgramFilter).toBe(true);
  });
  it('defaults to RELEVANCE sort and detects an empty search', () => {
    const c = buildSchoolSearchCriteria({ ...base, keyword: '   ' });
    expect(c.sort).toBe('RELEVANCE');
    expect(isEmptySearch(c)).toBe(true);
  });
  it('drops out-of-range TOPIK values', () => {
    expect(buildSchoolSearchCriteria({ ...base, topikLevels: [0, 3, 9] }).program.topikLevels).toEqual([0, 3]);
  });
});

describe('programMatches', () => {
  it('matches TOPIK exactly (TOPIK 3 does not match a TOPIK 2 program)', () => {
    const c = buildSchoolSearchCriteria({ ...base, topikLevels: [3] }).program;
    expect(programMatches(program({ topikMin: 3 }), c)).toBe(true);
    expect(programMatches(program({ topikMin: 2 }), c)).toBe(false);
  });
  it('uses half-open tuition bands', () => {
    const c = buildSchoolSearchCriteria({ ...base, tuitionRanges: ['FROM_5M_TO_7M'] }).program;
    expect(programMatches(program({ annualTuitionKrw: 5_000_000 }), c)).toBe(true);
    expect(programMatches(program({ annualTuitionKrw: 7_000_000 }), c)).toBe(false);
  });
  it('requires all conditions on the same program', () => {
    const c = buildSchoolSearchCriteria({ ...base, levels: ['LANGUAGE'], topikLevels: [3] }).program;
    // a language program with TOPIK 0 + a bachelor with TOPIK 3 must NOT combine
    expect(programMatches(program({ level: 'LANGUAGE', programType: 'LANGUAGE', topikMin: 0 }), c)).toBe(false);
    expect(programMatches(program({ level: 'BACHELOR', topikMin: 3 }), c)).toBe(false);
  });
  it('ignores inactive programs', () => {
    expect(programMatches(program({ isActive: false }), buildSchoolSearchCriteria(base).program)).toBe(false);
  });
});
