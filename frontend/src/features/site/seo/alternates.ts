import { LOCALES, DEFAULT_LOCALE, type Locale } from '@/shared/config/i18n';
import { publicEnv } from '@/shared/config/env';

/** Localised URL for a website path (vi has no prefix). */
export const localizedPath = (locale: string, path: string) => (locale === DEFAULT_LOCALE ? path : `/${locale}${path === '/' ? '' : path}`);
export const absoluteUrl = (path: string) => new URL(path, publicEnv.NEXT_PUBLIC_SITE_URL).toString();

/** canonical + hreflang vi/ko/en/x-default for every public page (nko-frontend §10). */
export function alternates(locale: string, path: string) {
  const languages: Record<string, string> = Object.fromEntries(LOCALES.map((l: Locale) => [l, localizedPath(l, path)]));
  languages['x-default'] = localizedPath(DEFAULT_LOCALE, path);
  return { canonical: localizedPath(locale, path), languages };
}
