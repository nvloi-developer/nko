// Static site data. Contacts, social links and homepage numbers moved to CMS › Cấu hình website (features/site-settings).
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
