import { LOCALES, type Locale } from '@/shared/config/i18n';
import type { ContentStatus, InstructionLanguage, IntakeMonth, Ownership, StudyLevel, TopTier, TuitionPeriod } from '@/shared/constants/enums';
import { SLUG_PATTERN, slugify } from '@/shared/lib/slugify';
import type { AdminSchoolRecord, SaveSchoolPayload } from './school-admin';

type L<T> = Record<Locale, T>;
const L_ = <T,>(f: () => T): L<T> => Object.fromEntries(LOCALES.map((l) => [l, f()])) as L<T>;
const str = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v));
let seq = 0;
export const newKey = () => `k${Date.now().toString(36)}${(seq++).toString(36)}`;

export interface SchoolText { name: string; shortDescription: string; overview: string; highlights: string; admissionRequirements: string; dormitoryInfo: string; seoTitle: string; seoDescription: string }
export interface ProgramForm {
  key: string; id?: string; level: StudyLevel; majorId: string; tuitionAmount: string; tuitionPeriod: TuitionPeriod; topikMin: number; durationMonths: string;
  intakes: IntakeMonth[]; instructionLanguage: InstructionLanguage; isActive: boolean; text: L<{ name: string; notes: string }>;
}
export interface ScholarshipForm { key: string; discountPercent: string; text: L<{ name: string; criteria: string; benefit: string }> }
export interface MediaForm { key: string; url: string; altText: string }

export interface SchoolForm {
  slug: string; slugTouched: boolean; koreanName: string; regionId: string; city: string; address: string; googleMapsUrl: string; websiteUrl: string;
  ownership: Ownership | ''; foundedYear: string; topTier: TopTier | ''; totalStudents: string; internationalStudents: string;
  hasDormitory: boolean; dormitoryFeeMin: string; dormitoryFeeMax: string; applicationFee: string; logoUrl: string | null; coverUrl: string | null;
  isFeatured: boolean; featuredOrder: string; status: ContentStatus; sortOrder: number;
  text: L<SchoolText>; programs: ProgramForm[]; scholarships: ScholarshipForm[]; media: MediaForm[];
}

export type SchoolTab = 'info' | 'content' | 'programs' | 'scholarships' | 'media';
/** field → message key under admin.schoolForm.* (or common.required). */
export type SchoolFormErrors = Partial<Record<'slug' | 'koreanName' | 'regionId' | 'googleMapsUrl' | 'websiteUrl' | 'foundedYear' | 'dormitoryFeeMax' | 'internationalStudents' | 'featuredOrder' | 'name', string>>;
export const ERROR_TAB: Record<keyof SchoolFormErrors, SchoolTab> = {
  slug: 'info', koreanName: 'info', regionId: 'info', googleMapsUrl: 'info', websiteUrl: 'info', foundedYear: 'info', dormitoryFeeMax: 'info', internationalStudents: 'info', featuredOrder: 'info', name: 'content',
};

const emptyText = (): SchoolText => ({ name: '', shortDescription: '', overview: '', highlights: '', admissionRequirements: '', dormitoryInfo: '', seoTitle: '', seoDescription: '' });
export const emptyProgram = (): ProgramForm => ({
  key: newKey(), level: 'BACHELOR', majorId: '', tuitionAmount: '', tuitionPeriod: 'PER_SEMESTER', topikMin: 0, durationMonths: '',
  intakes: ['MARCH', 'SEPTEMBER'], instructionLanguage: 'KOREAN', isActive: true, text: L_(() => ({ name: '', notes: '' })),
});
export const emptyScholarship = (): ScholarshipForm => ({ key: newKey(), discountPercent: '', text: L_(() => ({ name: '', criteria: '', benefit: '' })) });

export function toSchoolForm(r: AdminSchoolRecord | null): SchoolForm {
  const text = L_(emptyText);
  r?.translations.forEach((t) => {
    text[t.locale] = {
      name: t.name ?? '', shortDescription: t.shortDescription ?? '', overview: t.overview ?? '', highlights: (t.highlights ?? []).join('\n'),
      admissionRequirements: t.admissionRequirements ?? '', dormitoryInfo: t.dormitoryInfo ?? '', seoTitle: t.seoTitle ?? '', seoDescription: t.seoDescription ?? '',
    };
  });
  return {
    slug: r?.slug ?? '', slugTouched: !!r, koreanName: r?.koreanName ?? '', regionId: r?.regionId ?? '', city: r?.city ?? '', address: r?.address ?? '',
    googleMapsUrl: r?.googleMapsUrl ?? '', websiteUrl: r?.websiteUrl ?? '', ownership: r?.ownership ?? '', foundedYear: str(r?.foundedYear), topTier: r?.topTier ?? '',
    totalStudents: str(r?.totalStudents), internationalStudents: str(r?.internationalStudents), hasDormitory: r?.hasDormitory ?? false,
    dormitoryFeeMin: str(r?.dormitoryFeeMin), dormitoryFeeMax: str(r?.dormitoryFeeMax), applicationFee: str(r?.applicationFee),
    logoUrl: r?.logoUrl ?? null, coverUrl: r?.coverUrl ?? null, isFeatured: r?.isFeatured ?? false, featuredOrder: str(r?.featuredOrder),
    status: r?.status ?? 'DRAFT', sortOrder: r?.sortOrder ?? 0, text,
    programs: [...(r?.programs ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map((p) => {
      const pt = L_(() => ({ name: '', notes: '' }));
      p.translations.forEach((t) => { pt[t.locale] = { name: t.name ?? '', notes: t.notes ?? '' }; });
      return {
        key: newKey(), id: p.id, level: p.level, majorId: p.majorId ?? '', tuitionAmount: String(p.tuitionAmount), tuitionPeriod: p.tuitionPeriod, topikMin: p.topikMin,
        durationMonths: str(p.durationMonths), intakes: p.intakes, instructionLanguage: p.instructionLanguage, isActive: p.isActive, text: pt,
      };
    }),
    scholarships: [...(r?.scholarships ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map((s) => {
      const st = L_(() => ({ name: '', criteria: '', benefit: '' }));
      s.translations.forEach((t) => { st[t.locale] = { name: t.name ?? '', criteria: t.criteria ?? '', benefit: t.benefit ?? '' }; });
      return { key: newKey(), discountPercent: str(s.discountPercent), text: st };
    }),
    media: [...(r?.media ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map((m) => ({ key: newKey(), url: m.url, altText: m.altText ?? '' })),
  };
}

/** New school: slug follows the Vietnamese name until the admin edits it by hand. */
export const withAutoSlug = (f: SchoolForm): SchoolForm => (f.slugTouched ? f : { ...f, slug: slugify(f.text.vi.name) });

const URL_RE = /^https?:\/\/\S+$/i;
const int = (v: string): number | null => (v.trim() === '' ? null : Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : NaN);

export function validateSchoolForm(f: SchoolForm, currentYear = new Date().getFullYear()): SchoolFormErrors {
  const e: SchoolFormErrors = {};
  if (!SLUG_PATTERN.test(f.slug)) e.slug = 'errSlug';
  if (!f.koreanName.trim()) e.koreanName = 'required';
  if (!f.regionId) e.regionId = 'required';
  if (f.googleMapsUrl.trim() && !URL_RE.test(f.googleMapsUrl.trim())) e.googleMapsUrl = 'errUrl';
  if (f.websiteUrl.trim() && !URL_RE.test(f.websiteUrl.trim())) e.websiteUrl = 'errUrl';
  const year = int(f.foundedYear);
  if (year !== null && (Number.isNaN(year) || year < 1800 || year > currentYear)) e.foundedYear = 'errYear';
  const dMin = int(f.dormitoryFeeMin), dMax = int(f.dormitoryFeeMax);
  if (dMin !== null && dMax !== null && dMax < dMin) e.dormitoryFeeMax = 'errDormRange';
  const tot = int(f.totalStudents), intl = int(f.internationalStudents);
  if (tot !== null && intl !== null && intl > tot) e.internationalStudents = 'invalid';
  const fo = int(f.featuredOrder);
  if (f.isFeatured && (fo === null || Number.isNaN(fo) || fo < 1 || fo > 99)) e.featuredOrder = 'errFeaturedOrder';
  if (!f.text.vi.name.trim()) e.name = 'nameViRequired';
  return e;
}

/** Program dialog rules (messages under admin.programs.*). */
export function validateProgram(p: ProgramForm): Partial<Record<'majorId' | 'tuitionAmount' | 'intakes', string>> {
  const e: Partial<Record<'majorId' | 'tuitionAmount' | 'intakes', string>> = {};
  if (p.level !== 'LANGUAGE' && !p.majorId) e.majorId = 'errMajor';
  const fee = Number(p.tuitionAmount);
  if (p.tuitionAmount.trim() === '' || !Number.isFinite(fee) || fee < 0) e.tuitionAmount = 'required';
  if (!p.intakes.length) e.intakes = 'errIntakes';
  return e;
}

const nn = (v: string) => (v.trim() ? v.trim() : null);
const num = (v: string) => { const n = int(v); return n === null || Number.isNaN(n) ? null : n; };

/**
 * Form → API body. ko/en sent only when named; a program without a display name gets
 * "<level> – <major>" in Vietnamese (the backend requires a vi name).
 */
export function toSchoolPayload(f: SchoolForm, labels: { level: (l: StudyLevel) => string; major: (id: string) => string }, status: ContentStatus = f.status): SaveSchoolPayload {
  return {
    slug: f.slug.trim(), koreanName: f.koreanName.trim(), regionId: f.regionId, city: nn(f.city), address: nn(f.address),
    googleMapsUrl: nn(f.googleMapsUrl), websiteUrl: nn(f.websiteUrl), ownership: f.ownership || null, foundedYear: num(f.foundedYear), topTier: f.topTier || null,
    totalStudents: num(f.totalStudents), internationalStudents: num(f.internationalStudents), hasDormitory: f.hasDormitory,
    dormitoryFeeMin: f.hasDormitory ? num(f.dormitoryFeeMin) : null, dormitoryFeeMax: f.hasDormitory ? num(f.dormitoryFeeMax) : null, applicationFee: num(f.applicationFee),
    logoUrl: f.logoUrl, coverUrl: f.coverUrl, isFeatured: f.isFeatured, featuredOrder: f.isFeatured ? num(f.featuredOrder) : null, status, sortOrder: f.sortOrder,
    translations: LOCALES.filter((l) => l === 'vi' || f.text[l].name.trim()).map((l) => {
      const t = f.text[l];
      return {
        locale: l, name: t.name.trim(), shortDescription: nn(t.shortDescription), overview: nn(t.overview),
        highlights: t.highlights.split('\n').map((h) => h.trim()).filter(Boolean).slice(0, 12),
        admissionRequirements: nn(t.admissionRequirements), dormitoryInfo: nn(t.dormitoryInfo), seoTitle: nn(t.seoTitle), seoDescription: nn(t.seoDescription),
      };
    }),
    programs: f.programs.map((p, i) => {
      const majorId = p.level === 'LANGUAGE' ? null : p.majorId || null;
      const fallback = majorId ? `${labels.level(p.level)} – ${labels.major(majorId)}` : labels.level(p.level);
      return {
        ...(p.id ? { id: p.id } : {}), level: p.level, majorId, tuitionAmount: Math.max(0, Math.trunc(Number(p.tuitionAmount) || 0)), tuitionPeriod: p.tuitionPeriod,
        topikMin: p.topikMin, durationMonths: num(p.durationMonths), intakes: p.intakes, instructionLanguage: p.instructionLanguage, isActive: p.isActive, sortOrder: i,
        translations: LOCALES.filter((l) => l === 'vi' || p.text[l].name.trim() || p.text[l].notes.trim()).map((l) => ({
          locale: l, name: p.text[l].name.trim() || (l === 'vi' ? fallback : p.text.vi.name.trim() || fallback), notes: nn(p.text[l].notes),
        })),
      };
    }),
    scholarships: f.scholarships.filter((s) => s.text.vi.name.trim()).map((s, i) => ({
      discountPercent: num(s.discountPercent), sortOrder: i,
      translations: LOCALES.filter((l) => l === 'vi' || s.text[l].name.trim()).map((l) => ({ locale: l, name: s.text[l].name.trim(), criteria: nn(s.text[l].criteria), benefit: nn(s.text[l].benefit) })),
    })),
    media: f.media.map((m, i) => ({ url: m.url, altText: nn(m.altText), sortOrder: i })),
  };
}

/** Languages (except vi) without a school name → orange dot on the content tab. */
export const missingSchoolLocales = (f: SchoolForm): Locale[] => LOCALES.filter((l) => l !== 'vi' && !f.text[l].name.trim());

/** Annual tuition (mirrors the DB generated column): 10-week term ×4, semester ×2. */
export const annualTuition = (amount: number, period: TuitionPeriod) => (period === 'PER_TERM' ? amount * 4 : period === 'PER_SEMESTER' ? amount * 2 : amount);
