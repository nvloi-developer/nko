import { describe, expect, it } from 'vitest';
import { AUTH_COOKIE_NAME, isRealmCookie, realmOfPath } from './auth-realm';

describe('auth realm', () => {
  it('maps /admin paths to the admin realm and everything else to the site', () => {
    expect(realmOfPath('/admin')).toBe('admin');
    expect(realmOfPath('/admin/schools/1')).toBe('admin');
    expect(realmOfPath('/administrator')).toBe('site');
    expect(realmOfPath('/ko/tai-khoan')).toBe('site');
  });
  it('keeps the two session cookies apart', () => {
    expect(AUTH_COOKIE_NAME.site).not.toBe(AUTH_COOKIE_NAME.admin);
    expect(isRealmCookie('sb-nko-admin.0', 'admin')).toBe(true);
    expect(isRealmCookie('sb-nko-admin', 'site')).toBe(false);
    expect(isRealmCookie('sb-nko-site-code-verifier', 'site')).toBe(true);
  });
});
