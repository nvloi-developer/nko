import { ValidationError } from '../../../shared/domain/domain-error';
import { SiteSettings, validateSiteSettings } from './site-settings';

const base = (): SiteSettings => ({
  hotline: ' 1900 6868 ', email: 'tuvan@nko.vn', hours: '8:00–22:00', address: 'Q.1, TP.HCM', license: 'GP số 1',
  zalo: 'https://zalo.me/nko', messenger: '', facebook: null, kakao: '  ',
  heroStats: ['98%', '600+', '50+', '8–22h'], bandStats: ['75.000+', '98%', '600+', '50+'],
});

const errorsOf = (s: SiteSettings): string[] => {
  try {
    validateSiteSettings(s);
    return [];
  } catch (e) {
    expect(e).toBeInstanceOf(ValidationError);
    return (e as ValidationError).details as string[];
  }
};

describe('validateSiteSettings', () => {
  it('trims values and turns empty social links into null', () => {
    const s = validateSiteSettings(base());
    expect(s.hotline).toBe('1900 6868');
    expect(s.messenger).toBeNull();
    expect(s.kakao).toBeNull();
    expect(s.zalo).toBe('https://zalo.me/nko');
  });

  it('rejects a bad hotline, email and non-https links', () => {
    const errs = errorsOf({ ...base(), hotline: 'call me', email: 'nope', facebook: 'http://facebook.com/x', kakao: 'javascript:alert(1)' });
    expect(errs.some((e) => e.startsWith('hotline'))).toBe(true);
    expect(errs.some((e) => e.startsWith('email'))).toBe(true);
    expect(errs.some((e) => e.startsWith('facebook'))).toBe(true);
    expect(errs.some((e) => e.startsWith('kakao'))).toBe(true);
  });

  it('needs exactly 4 short numbers in each row', () => {
    const errs = errorsOf({ ...base(), heroStats: ['1', '2', '3'], bandStats: ['1', '2', '', '1234567890123'] });
    expect(errs).toEqual(expect.arrayContaining(['heroStats: exactly 4 values', 'bandStats[2]: required', 'bandStats[3]: at most 12 characters']));
  });

  it('requires hours, address and license', () => {
    const errs = errorsOf({ ...base(), hours: ' ', address: '', license: '' });
    expect(errs).toEqual(expect.arrayContaining(['hours: required', 'address: required', 'license: required']));
  });
});
