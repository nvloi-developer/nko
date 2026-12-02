import { Locale } from '../../../shared/domain/constants/enums';
import { assertHasDefaultTranslation } from '../../../shared/domain/translation';
import { ValidationError } from '../../../shared/domain/domain-error';

/** Regions and majors share one shape: a key (region code / major slug) + translated name. */
export type CatalogKind = 'region' | 'major';

export interface CatalogTranslation {
  locale: Locale;
  name: string;
}

export interface CatalogItemProps {
  key: string;
  sortOrder: number;
  isActive: boolean;
  translations: CatalogTranslation[];
}

const KEY_PATTERN: Record<CatalogKind, RegExp> = {
  region: /^[A-Z][A-Z0-9_]{1,30}$/, // SEOUL, GYEONGGI…
  major: /^[a-z0-9]+(-[a-z0-9]+)*$/, // computer-science
};

export function validateCatalogItem(kind: CatalogKind, props: CatalogItemProps): CatalogItemProps {
  if (!KEY_PATTERN[kind].test(props.key)) {
    throw new ValidationError(kind === 'region' ? 'Region code must be UPPER_SNAKE' : 'Major slug must be kebab-case');
  }
  if (!assertHasDefaultTranslation(props.translations, 'name')) {
    throw new ValidationError('Vietnamese name is required');
  }
  return {
    ...props,
    translations: props.translations.filter((t) => t.name.trim()).map((t) => ({ ...t, name: t.name.trim() })),
  };
}
