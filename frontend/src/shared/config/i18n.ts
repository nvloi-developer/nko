// Single source for locales (same values as backend shared/domain/constants/enums.ts → LOCALES).
export const LOCALES = ['vi', 'ko', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'vi';
export const LOCALE_LABELS: Record<Locale, string> = { vi: 'Tiếng Việt', ko: '한국어', en: 'English' };
export const LOCALE_SHORT: Record<Locale, string> = { vi: 'VI', ko: 'KO', en: 'EN' };
export const LOCALE_HTML_LANG: Record<Locale, string> = { vi: 'vi-VN', ko: 'ko-KR', en: 'en' };
export const LOCALE_INTL: Record<Locale, string> = { vi: 'vi-VN', ko: 'ko-KR', en: 'en-US' };
export const isLocale = (v: unknown): v is Locale => typeof v === 'string' && (LOCALES as readonly string[]).includes(v);
export const toLocale = (v: string | undefined): Locale => (isLocale(v) ? v : DEFAULT_LOCALE);
