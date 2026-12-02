import { annualTuition, SchoolProps, validateSchool } from './school';

const valid = (): SchoolProps => ({
  slug: 'mau-seoul-university', koreanName: '서울대학교', regionId: 'r1', hasDormitory: true, isFeatured: false,
  featuredOrder: 3, status: 'DRAFT', sortOrder: 0,
  translations: [{ locale: 'vi', name: '[Mẫu] ĐH Seoul', highlights: [' A ', ''] }],
  programs: [{
    level: 'LANGUAGE', majorId: null, tuitionAmount: 1_700_000, tuitionPeriod: 'PER_TERM', topikMin: 0, intakes: ['MARCH'],
    instructionLanguage: 'KOREAN', isActive: true, sortOrder: 0, translations: [{ locale: 'vi', name: 'Khoá tiếng' }],
  }],
  scholarships: [], media: [],
});

describe('validateSchool', () => {
  it('normalises highlights and clears featuredOrder when not featured', () => {
    const r = validateSchool(valid(), 2026);
    expect(r.translations[0].highlights).toEqual(['A']);
    expect(r.featuredOrder).toBeNull();
  });
  it('rejects a language program with a major and a missing vi name', () => {
    const p = valid();
    p.programs[0].majorId = 'm1';
    p.translations = [{ locale: 'en', name: 'X', highlights: [] }];
    expect(() => validateSchool(p, 2026)).toThrow('Invalid school');
  });
});

describe('annualTuition', () => {
  it('normalises to a year', () => {
    expect(annualTuition(1_700_000, 'PER_TERM')).toBe(6_800_000);
    expect(annualTuition(3_000_000, 'PER_SEMESTER')).toBe(6_000_000);
    expect(annualTuition(9_000_000, 'PER_YEAR')).toBe(9_000_000);
  });
});
