import { DEFAULT_LOCALE, Locale } from './constants/enums';

/** Picks the requested locale, falling back to `vi` (always present). */
export function pickTranslation<T extends { locale: Locale | string }>(
  translations: readonly T[],
  locale: Locale,
): T | undefined {
  return (
    translations.find((t) => t.locale === locale) ??
    translations.find((t) => t.locale === DEFAULT_LOCALE) ??
    translations[0]
  );
}

/** Write rule: every translatable entity must have a non-empty `vi` translation. */
export function assertHasDefaultTranslation<T extends { locale: string }>(
  translations: readonly T[],
  requiredField: keyof T,
): boolean {
  const vi = translations.find((t) => t.locale === DEFAULT_LOCALE);
  const value = vi?.[requiredField];
  return typeof value === 'string' && value.trim().length > 0;
}
