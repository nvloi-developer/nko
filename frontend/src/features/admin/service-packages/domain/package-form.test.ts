import { describe, expect, it } from 'vitest';
import { missingPackageLocales, toForm, toPayload, validatePackage } from './package-form';

describe('package form', () => {
  it('validates code, vi name and vi item content', () => {
    const f = toForm(null, 'STUDY_FROM_VN', 1);
    expect(validatePackage(f)).toEqual({ code: 'errCode', name: 'nameViRequired', items: 'itemViRequired' });
    f.code = 'vn_full'; f.text.vi.name = 'Trọn gói'; f.items[0].text.vi = 'Hồ sơ';
    expect(validatePackage(f)).toEqual({});
  });
  it('builds the payload: upper-case code, only filled languages, blank items dropped', () => {
    const f = toForm(null, 'MAJOR_IN_KR', 2);
    f.code = 'kr_basic'; f.text.vi.name = 'Cơ bản'; f.text.en.name = 'Basic'; f.items[0].text.vi = 'A'; f.items[0].text.en = 'A en';
    f.items.push({ key: 'x', text: { vi: ' ', ko: '', en: '' } });
    const p = toPayload(f);
    expect(p.code).toBe('KR_BASIC');
    expect(p.translations.map((t) => t.locale)).toEqual(['vi', 'en']);
    expect(p.items).toEqual([{ translations: [{ locale: 'vi', content: 'A' }, { locale: 'en', content: 'A en' }] }]);
    expect(missingPackageLocales(f)).toEqual(['ko']);
  });
});
