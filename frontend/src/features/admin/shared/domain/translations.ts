import { LOCALES, type Locale } from '@/shared/config/i18n';

/** A translation row as the API sends/receives it (school, program, package…). */
export type Translated<T> = T & { locale: Locale };

/** Index rows by locale, creating empty ones for missing languages (form state). */
export function byLocale<T extends object>(rows: Translated<T>[] | undefined, empty: () => T): Record<Locale, T> {
  const out = {} as Record<Locale, T>;
  for (const l of LOCALES) {
    const found = rows?.find((r) => r.locale === l);
    out[l] = found ? ({ ...empty(), ...stripLocale(found) } as T) : empty();
  }
  return out;
}

const stripLocale = <T extends object>(r: Translated<T>): T => {
  const { locale: _l, ...rest } = r as Translated<T> & Record<string, unknown>;
  return rest as unknown as T;
};

/**
 * Form state → API rows. `vi` is always sent; ko/en only when the key field has content
 * (empty language = website falls back to Vietnamese).
 */
export function toRows<T extends object>(state: Record<Locale, T>, isFilled: (t: T) => boolean): Translated<T>[] {
  return LOCALES.filter((l) => l === 'vi' || isFilled(state[l])).map((l) => ({ ...state[l], locale: l }));
}

/** Locales (except vi) still missing a translation → orange dot on the tab. */
export const missingLocales = <T>(state: Record<Locale, T>, isFilled: (t: T) => boolean): Locale[] =>
  LOCALES.filter((l) => l !== 'vi' && !isFilled(state[l]));

/** Empty strings → null for optional text columns. */
export const nullIfBlank = (v: string | null | undefined): string | null => (v && v.trim() ? v.trim() : null);
