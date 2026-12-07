import { ValidationError } from '../../../shared/domain/domain-error';

/** Website-wide settings (one copy for every language). Labels for the numbers stay in the i18n files. */
export interface SiteSettings {
  hotline: string;
  email: string;
  hours: string;
  address: string;
  license: string;
  /** Empty / null = the button and footer link are hidden. */
  zalo: string | null;
  messenger: string | null;
  facebook: string | null;
  kakao: string | null;
  /** Hero numbers, in order: visa, students, partners, support. */
  heroStats: string[];
  /** Band numbers, in order: students, visa, flown, partners. */
  bandStats: string[];
}

export const SITE_SOCIAL_KEYS = ['zalo', 'messenger', 'facebook', 'kakao'] as const;
export const SITE_STAT_COUNT = 4;
export const SITE_STAT_MAX = 12;

const LIMITS = { hotline: 20, email: 120, hours: 40, address: 200, license: 120, social: 300 } as const;
const HOTLINE_RE = /^[0-9 +().-]{6,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isHttpsUrl = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && !!u.hostname;
  } catch {
    return false;
  }
};

/** Trims, turns empty social links into null and checks every rule. Throws ValidationError with all problems. */
export function validateSiteSettings(input: SiteSettings): SiteSettings {
  const errors: string[] = [];
  const s: SiteSettings = {
    hotline: input.hotline.trim(),
    email: input.email.trim(),
    hours: input.hours.trim(),
    address: input.address.trim(),
    license: input.license.trim(),
    zalo: input.zalo?.trim() || null,
    messenger: input.messenger?.trim() || null,
    facebook: input.facebook?.trim() || null,
    kakao: input.kakao?.trim() || null,
    heroStats: input.heroStats.map((v) => v.trim()),
    bandStats: input.bandStats.map((v) => v.trim()),
  };

  if (!HOTLINE_RE.test(s.hotline)) errors.push('hotline: digits, spaces and + ( ) . - only, 6–20 characters');
  if (!EMAIL_RE.test(s.email) || s.email.length > LIMITS.email) errors.push('email: invalid');
  for (const key of ['hours', 'address', 'license'] as const) {
    if (!s[key]) errors.push(`${key}: required`);
    else if (s[key].length > LIMITS[key]) errors.push(`${key}: at most ${LIMITS[key]} characters`);
  }
  for (const key of SITE_SOCIAL_KEYS) {
    const v = s[key];
    if (v && (v.length > LIMITS.social || !isHttpsUrl(v))) errors.push(`${key}: must be an https:// link or empty`);
  }
  for (const key of ['heroStats', 'bandStats'] as const) {
    if (s[key].length !== SITE_STAT_COUNT) errors.push(`${key}: exactly ${SITE_STAT_COUNT} values`);
    s[key].forEach((v, i) => {
      if (!v) errors.push(`${key}[${i}]: required`);
      else if (v.length > SITE_STAT_MAX) errors.push(`${key}[${i}]: at most ${SITE_STAT_MAX} characters`);
    });
  }
  if (errors.length) throw new ValidationError('Invalid site settings', errors);
  return s;
}
