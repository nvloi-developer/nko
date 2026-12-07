/** Website settings edited in CMS › Cấu hình website (one copy for all languages). Labels stay in messages. */
export interface SiteSettings {
  hotline: string;
  email: string;
  hours: string;
  address: string;
  license: string;
  zalo: string | null;
  messenger: string | null;
  facebook: string | null;
  kakao: string | null;
  heroStats: string[];
  bandStats: string[];
}

/** Label keys, in the same order as the stored values (messages home.stats.* / home.band.*). */
export const HERO_STAT_KEYS = ['visa', 'students', 'partners', 'support'] as const;
export const BAND_STAT_KEYS = ['students', 'visa', 'flown', 'partners'] as const;
export const SITE_SOCIAL_KEYS = ['zalo', 'messenger', 'facebook', 'kakao'] as const;
export type SiteSocialKey = (typeof SITE_SOCIAL_KEYS)[number];
export const SITE_STAT_MAX = 12;

export const hotlineHref = (hotline: string) => `tel:${hotline.replace(/[^0-9+]/g, '')}`;

export const heroStats = (s: SiteSettings) => HERO_STAT_KEYS.map((key, i) => ({ key, value: s.heroStats[i] ?? '' }));
export const bandStats = (s: SiteSettings) => BAND_STAT_KEYS.map((key, i) => ({ key, value: s.bandStats[i] ?? '' }));

/** Used only when the API cannot be reached, so the site chrome still renders (same values as the first migration). */
export const SITE_SETTINGS_FALLBACK: SiteSettings = {
  hotline: '1900 6868',
  email: 'tuvan@nko.vn',
  hours: '8:00–22:00',
  address: 'Tầng X, Tòa nhà ABC, Q.1, TP.HCM',
  license: 'GP tư vấn du học số: ......./SGDĐT',
  zalo: 'https://zalo.me/',
  messenger: 'https://m.me/',
  facebook: 'https://www.facebook.com/',
  kakao: 'https://www.kakaocorp.com/',
  heroStats: ['98%', '600+', '50+', '8–22h'],
  bandStats: ['75.000+', '98%', '600+', '50+'],
};
