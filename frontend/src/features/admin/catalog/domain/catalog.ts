import { z } from 'zod';
import type { Locale } from '@/shared/config/i18n';
import type { PermissionResource } from '@/shared/constants/permissions';

export type CatalogKind = 'major' | 'region';

export interface CatalogItem {
  id: string;
  key: string;
  sortOrder: number;
  isActive: boolean;
  schoolCount: number;
  updatedAt: string;
  translations: { locale: Locale; name: string }[];
}

export interface CatalogPayload {
  key: string;
  sortOrder: number;
  isActive: boolean;
  translations: { locale: Locale; name: string }[];
}

/** Region = UPPER_SNAKE code, major = kebab-case slug (same rules as the backend). */
export const KEY_PATTERN: Record<CatalogKind, RegExp> = { region: /^[A-Z0-9]+(_[A-Z0-9]+)*$/, major: /^[a-z0-9]+(-[a-z0-9]+)*$/ };
export const RESOURCE_OF: Record<CatalogKind, PermissionResource> = { major: 'major', region: 'region' };

export const catalogFormSchema = (kind: CatalogKind) =>
  z.object({
    key: z.string().trim().regex(KEY_PATTERN[kind], kind === 'major' ? 'errKeyMajor' : 'errKeyRegion'),
    vi: z.string().trim().min(1, 'required').max(120),
    ko: z.string().trim().max(120),
    en: z.string().trim().max(120),
    sortOrder: z.coerce.number().int().min(0),
    isActive: z.boolean(),
  });
export type CatalogFormValues = z.infer<ReturnType<typeof catalogFormSchema>>;

export const nameOf = (i: CatalogItem, l: Locale) => i.translations.find((t) => t.locale === l)?.name ?? '';

export const toFormValues = (i: CatalogItem | null, nextOrder: number): CatalogFormValues => ({
  key: i?.key ?? '',
  vi: i ? nameOf(i, 'vi') : '',
  ko: i ? nameOf(i, 'ko') : '',
  en: i ? nameOf(i, 'en') : '',
  sortOrder: i?.sortOrder ?? nextOrder,
  isActive: i?.isActive ?? true,
});

export const toPayload = (v: CatalogFormValues): CatalogPayload => ({
  key: v.key.trim(),
  sortOrder: v.sortOrder,
  isActive: v.isActive,
  translations: (['vi', 'ko', 'en'] as const).filter((l) => l === 'vi' || v[l].trim()).map((l) => ({ locale: l, name: v[l].trim() })),
});
