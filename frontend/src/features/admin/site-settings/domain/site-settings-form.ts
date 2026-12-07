import { SITE_SOCIAL_KEYS, SITE_STAT_MAX, type SiteSettings } from '@/features/site-settings/domain/site-settings';

/** Form state: every field is a plain string (empty social link = hidden on the website). */
export interface SiteSettingsForm {
  hotline: string;
  email: string;
  hours: string;
  address: string;
  license: string;
  zalo: string;
  messenger: string;
  facebook: string;
  kakao: string;
  heroStats: string[];
  bandStats: string[];
}

export type SiteSettingsTextKey = Exclude<keyof SiteSettingsForm, 'heroStats' | 'bandStats'>;
export type SiteSettingsErrorCode = 'errHotline' | 'errEmail' | 'errRequired' | 'errUrl' | 'errStat';
/** Keys: text fields, or `heroStats.0` … `bandStats.3`. */
export type SiteSettingsErrors = Partial<Record<string, SiteSettingsErrorCode>>;

const HOTLINE_RE = /^[0-9 +().-]{6,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HTTPS_RE = /^https:\/\/[^\s/]+\.[^\s]+$/i;

export const toForm = (s: SiteSettings): SiteSettingsForm => ({
  hotline: s.hotline, email: s.email, hours: s.hours, address: s.address, license: s.license,
  zalo: s.zalo ?? '', messenger: s.messenger ?? '', facebook: s.facebook ?? '', kakao: s.kakao ?? '',
  heroStats: [...s.heroStats], bandStats: [...s.bandStats],
});

export const toPayload = (f: SiteSettingsForm): SiteSettings => ({
  hotline: f.hotline.trim(), email: f.email.trim(), hours: f.hours.trim(), address: f.address.trim(), license: f.license.trim(),
  zalo: f.zalo.trim() || null, messenger: f.messenger.trim() || null, facebook: f.facebook.trim() || null, kakao: f.kakao.trim() || null,
  heroStats: f.heroStats.map((v) => v.trim()), bandStats: f.bandStats.map((v) => v.trim()),
});

/** Same rules as the backend domain (site-settings.ts); the backend stays the final check. */
export function validateSiteSettings(f: SiteSettingsForm): SiteSettingsErrors {
  const e: SiteSettingsErrors = {};
  if (!HOTLINE_RE.test(f.hotline.trim())) e.hotline = 'errHotline';
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'errEmail';
  for (const k of ['hours', 'address', 'license'] as const) if (!f[k].trim()) e[k] = 'errRequired';
  for (const k of SITE_SOCIAL_KEYS) { const v = f[k].trim(); if (v && !HTTPS_RE.test(v)) e[k] = 'errUrl'; }
  for (const k of ['heroStats', 'bandStats'] as const) {
    f[k].forEach((v, i) => {
      if (!v.trim()) e[`${k}.${i}`] = 'errRequired';
      else if (v.trim().length > SITE_STAT_MAX) e[`${k}.${i}`] = 'errStat';
    });
  }
  return e;
}

/** Number of inputs that differ from the saved copy (shown in the save bar). */
export function countChanges(a: SiteSettingsForm, b: SiteSettingsForm): number {
  const text = (Object.keys(a) as (keyof SiteSettingsForm)[]).filter((k) => typeof a[k] === 'string' && a[k] !== b[k]).length;
  const stats = (['heroStats', 'bandStats'] as const).reduce((n, k) => n + a[k].filter((v, i) => v !== b[k][i]).length, 0);
  return text + stats;
}
