import { Locale, Track } from '../../../shared/domain/constants/enums';
import { ValidationError } from '../../../shared/domain/domain-error';
import { assertHasDefaultTranslation } from '../../../shared/domain/translation';

export interface ServicePackageProps {
  code: string;
  track: Track;
  isHighlighted: boolean;
  isPublished: boolean;
  sortOrder: number;
  translations: { locale: Locale; name: string; subtitle?: string | null; badge?: string | null; footnote?: string | null }[];
  /** Array order = display order (drag & drop in the CMS). */
  items: { translations: { locale: Locale; content: string }[] }[];
}

export function validateServicePackage(p: ServicePackageProps): ServicePackageProps {
  const errors: string[] = [];
  if (!/^[A-Z][A-Z0-9_]{1,40}$/.test(p.code)) errors.push('code must be UPPER_SNAKE');
  if (!assertHasDefaultTranslation(p.translations, 'name')) errors.push('Vietnamese name is required');
  p.items.forEach((it, i) => {
    if (!assertHasDefaultTranslation(it.translations, 'content')) errors.push(`items[${i}]: Vietnamese content is required`);
  });
  if (errors.length) throw new ValidationError('Invalid service package', errors);
  return {
    ...p,
    translations: p.translations.filter((t) => t.name.trim()),
    items: p.items.map((it) => ({ translations: it.translations.filter((t) => t.content.trim()) })),
  };
}
