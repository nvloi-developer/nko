import { describe, expect, it } from 'vitest';
import { annualTuition, emptyProgram, toSchoolForm, toSchoolPayload, validateProgram, validateSchoolForm, withAutoSlug } from './school-form';

const labels = { level: (l: string) => ({ BACHELOR: 'Đại học', LANGUAGE: 'Học tiếng Hàn' } as Record<string, string>)[l] ?? l, major: () => 'Kinh doanh' };

describe('school form', () => {
  it('auto slug follows the vi name until touched', () => {
    const f = toSchoolForm(null);
    f.text.vi.name = 'Đại học Yonsei';
    expect(withAutoSlug(f).slug).toBe('dai-hoc-yonsei');
    expect(withAutoSlug({ ...f, slugTouched: true, slug: 'yonsei' }).slug).toBe('yonsei');
  });
  it('validates required fields, urls, ranges and featured order', () => {
    const f = toSchoolForm(null);
    f.googleMapsUrl = 'maps.google.com'; f.dormitoryFeeMin = '500'; f.dormitoryFeeMax = '100'; f.isFeatured = true; f.foundedYear = '3000';
    expect(validateSchoolForm(f, 2026)).toEqual({
      slug: 'errSlug', koreanName: 'required', regionId: 'required', googleMapsUrl: 'errUrl', foundedYear: 'errYear', dormitoryFeeMax: 'errDormRange', featuredOrder: 'errFeaturedOrder', name: 'nameViRequired',
    });
  });
  it('program rules: major unless language, tuition, intakes', () => {
    const p = { ...emptyProgram(), intakes: [] };
    expect(validateProgram(p)).toEqual({ majorId: 'errMajor', tuitionAmount: 'required', intakes: 'errIntakes' });
    expect(validateProgram({ ...emptyProgram(), level: 'LANGUAGE', tuitionAmount: '1700000' })).toEqual({});
  });
  it('payload: nulls, vi fallback program name, language program has no major, featured order cleared', () => {
    const f = toSchoolForm(null);
    Object.assign(f, { slug: 'yonsei', koreanName: '연세대학교', regionId: 'r1', featuredOrder: '3', isFeatured: false });
    f.text.vi.name = 'Yonsei'; f.text.vi.highlights = 'A\n\n B ';
    f.programs = [{ ...emptyProgram(), majorId: 'm1', tuitionAmount: '4900000' }, { ...emptyProgram(), level: 'LANGUAGE', majorId: 'm1', tuitionAmount: '1700000' }];
    const p = toSchoolPayload(f, labels, 'PUBLISHED');
    expect(p.status).toBe('PUBLISHED');
    expect(p.featuredOrder).toBeNull();
    expect(p.translations).toHaveLength(1);
    expect(p.translations[0].highlights).toEqual(['A', 'B']);
    expect(p.programs[0].translations[0].name).toBe('Đại học – Kinh doanh');
    expect(p.programs[1].majorId).toBeNull();
    expect(p.programs[1].translations[0].name).toBe('Học tiếng Hàn');
  });
  it('annual tuition', () => {
    expect(annualTuition(1_700_000, 'PER_TERM')).toBe(6_800_000);
    expect(annualTuition(4_900_000, 'PER_SEMESTER')).toBe(9_800_000);
  });
});

describe('nextFeaturedOrder', () => {
  it('fills the first gap and stops at the limit', async () => {
    const { nextFeaturedOrder } = await import('./school-admin');
    expect(nextFeaturedOrder([])).toBe(1);
    expect(nextFeaturedOrder([1, 2, 4])).toBe(3);
    expect(nextFeaturedOrder([1, 2, 3, 4, 5, 6])).toBeNull();
  });
});
