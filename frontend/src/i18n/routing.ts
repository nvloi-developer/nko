import { defineRouting } from 'next-intl/routing';
import { DEFAULT_LOCALE, LOCALES } from '@/shared/config/i18n';
import { COOKIES } from '@/shared/constants/storage-keys';

/** vi has no prefix (/truong-nganh), ko/en are prefixed (/ko/truong-nganh). Slugs stay Vietnamese (nko-i18n §2). */
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'as-needed',
  localeCookie: { name: COOKIES.locale, maxAge: 60 * 60 * 24 * 365 },
});
