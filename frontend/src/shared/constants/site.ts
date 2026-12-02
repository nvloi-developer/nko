// v1 hard-coded site data (MASTER_PROMPT §2.1). Settings module → v2.
export const SITE_CONTACT = {
  hotline: '1900 6868',
  hotlineHref: 'tel:19006868',
  email: 'tuvan@nko.vn',
  hours: '8:00–22:00',
  address: 'Tầng X, Tòa nhà ABC, Q.1, TP.HCM',
  license: 'GP tư vấn du học số: ......./SGDĐT',
  social: {
    facebook: 'https://www.facebook.com/',
    zalo: 'https://zalo.me/',
    kakao: 'https://www.kakaocorp.com/',
    messenger: 'https://m.me/',
  },
} as const;

/** Hero numbers (home + auth art). Label keys live in messages home.stats.* */
export const HERO_STATS = [
  { value: '98%', key: 'visa' },
  { value: '600+', key: 'students' },
  { value: '50+', key: 'partners' },
  { value: '8–22h', key: 'support' },
] as const;

export const BAND_STATS = [
  { value: '75.000+', key: 'students' },
  { value: '98%', key: 'visa' },
  { value: '600+', key: 'flown' },
  { value: '50+', key: 'partners' },
] as const;

export const PARTNERS = [
  { ko: '연세대학교', en: 'Yonsei' },
  { ko: '한양대학교', en: 'Hanyang' },
  { ko: '경희대학교', en: 'Kyung Hee' },
  { ko: '아주대학교', en: 'Ajou' },
  { ko: '부산대학교', en: 'Pusan National' },
  { ko: '계명대학교', en: 'Keimyung' },
] as const;

/** Illustrative photos (Unsplash free licence) — downloaded by scripts/fetch-images.mjs; schools use CMS uploads. */
export const SITE_IMAGES = {
  seoulNight: '/images/seoul-night.jpg',
  hanok: '/images/hanok.jpg',
} as const;
