import { describe, expect, it } from 'vitest';
import { SITE_SETTINGS_FALLBACK } from '@/features/site-settings/domain/site-settings';
import { countChanges, toForm, toPayload, validateSiteSettings } from './site-settings-form';

describe('site settings form', () => {
  it('round-trips and turns empty links into null', () => {
    const f = { ...toForm(SITE_SETTINGS_FALLBACK), kakao: '  ', hotline: ' 0900 000 000 ' };
    const p = toPayload(f);
    expect(p.kakao).toBeNull();
    expect(p.hotline).toBe('0900 000 000');
    expect(validateSiteSettings(f)).toEqual({});
  });

  it('flags bad hotline, email, non-https links and long or empty numbers', () => {
    const f = { ...toForm(SITE_SETTINGS_FALLBACK), hotline: 'abc', email: 'x@', zalo: 'http://zalo.me/1', address: ' ', heroStats: ['', '1', '2', '1234567890123'] };
    expect(validateSiteSettings(f)).toEqual({ hotline: 'errHotline', email: 'errEmail', zalo: 'errUrl', address: 'errRequired', 'heroStats.0': 'errRequired', 'heroStats.3': 'errStat' });
  });

  it('counts changed inputs', () => {
    const a = toForm(SITE_SETTINGS_FALLBACK);
    expect(countChanges(a, a)).toBe(0);
    expect(countChanges({ ...a, email: 'a@b.vn', bandStats: ['1', ...a.bandStats.slice(1)] }, a)).toBe(2);
  });
});
