import { LOCALES, type Locale } from '@/shared/config/i18n';
import type { Track } from '@/shared/constants/enums';

type L<T> = Record<Locale, T>;

export interface AdminServicePackage {
  id: string;
  code: string;
  track: Track;
  isHighlighted: boolean;
  isPublished: boolean;
  sortOrder: number;
  updatedAt: string;
  translations: { locale: Locale; name: string; subtitle?: string | null; badge?: string | null; footnote?: string | null }[];
  items: { translations: { locale: Locale; content: string }[] }[];
}
export type PackagePayload = Omit<AdminServicePackage, 'id' | 'updatedAt'>;

export interface PackageForm {
  code: string;
  track: Track;
  isHighlighted: boolean;
  isPublished: boolean;
  sortOrder: number;
  text: L<{ name: string; subtitle: string; badge: string; footnote: string }>;
  items: { key: string; text: L<string> }[];
}

export type PackageFormErrors = Partial<Record<'code' | 'name' | 'items', string>>;
export const CODE_PATTERN = /^[A-Z0-9]+(_[A-Z0-9]+)*$/;

let seq = 0;
const key = () => `i${Date.now().toString(36)}${(seq++).toString(36)}`;
const emptyL = <T,>(v: () => T): L<T> => Object.fromEntries(LOCALES.map((l) => [l, v()])) as L<T>;

export const emptyItem = (): PackageForm['items'][number] => ({ key: key(), text: emptyL(() => '') });

export function toForm(p: AdminServicePackage | null, track: Track, nextOrder: number): PackageForm {
  const text = emptyL(() => ({ name: '', subtitle: '', badge: '', footnote: '' }));
  p?.translations.forEach((t) => { text[t.locale] = { name: t.name ?? '', subtitle: t.subtitle ?? '', badge: t.badge ?? '', footnote: t.footnote ?? '' }; });
  return {
    code: p?.code ?? '',
    track: p?.track ?? track,
    isHighlighted: p?.isHighlighted ?? false,
    isPublished: p?.isPublished ?? true,
    sortOrder: p?.sortOrder ?? nextOrder,
    text,
    items: p ? p.items.map((it) => { const e = emptyItem(); it.translations.forEach((t) => { e.text[t.locale] = t.content; }); return e; }) : [emptyItem()],
  };
}

/** Keys are messages under admin.packages.* */
export function validatePackage(f: PackageForm): PackageFormErrors {
  const e: PackageFormErrors = {};
  if (!CODE_PATTERN.test(f.code.trim().toUpperCase())) e.code = 'errCode';
  if (!f.text.vi.name.trim()) e.name = 'nameViRequired';
  if (f.items.some((i) => !i.text.vi.trim())) e.items = 'itemViRequired';
  return e;
}

/** ko/en rows are sent only when they have a name (website falls back to vi). Blank items are dropped. */
export function toPayload(f: PackageForm): PackagePayload {
  const nn = (v: string) => (v.trim() ? v.trim() : null);
  return {
    code: f.code.trim().toUpperCase(),
    track: f.track,
    isHighlighted: f.isHighlighted,
    isPublished: f.isPublished,
    sortOrder: f.sortOrder,
    translations: LOCALES.filter((l) => l === 'vi' || f.text[l].name.trim()).map((l) => ({ locale: l, name: f.text[l].name.trim(), subtitle: nn(f.text[l].subtitle), badge: nn(f.text[l].badge), footnote: nn(f.text[l].footnote) })),
    items: f.items.filter((i) => i.text.vi.trim()).map((i) => ({ translations: LOCALES.filter((l) => i.text[l].trim()).map((l) => ({ locale: l, content: i.text[l].trim() })) })),
  };
}

/** Missing translations per language (orange dot): name, or any item without that language. */
export const missingPackageLocales = (f: PackageForm): Locale[] =>
  LOCALES.filter((l) => l !== 'vi' && (!f.text[l].name.trim() || f.items.some((i) => i.text.vi.trim() && !i.text[l].trim())));

/** Record → payload unchanged except fields in `patch` (toggles and reordering from the list). */
export const recordToPayload = (p: AdminServicePackage, patch: Partial<PackagePayload> = {}): PackagePayload => ({
  code: p.code, track: p.track, isHighlighted: p.isHighlighted, isPublished: p.isPublished, sortOrder: p.sortOrder,
  translations: p.translations, items: p.items, ...patch,
});
