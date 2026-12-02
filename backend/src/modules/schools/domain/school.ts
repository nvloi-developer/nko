import {
  ContentStatus,
  InstructionLanguage,
  IntakeMonth,
  Locale,
  SchoolOwnership,
  SchoolTopTier,
  StudyLevel,
  TuitionPeriod,
} from '../../../shared/domain/constants/enums';
import { ValidationError } from '../../../shared/domain/domain-error';
import { assertHasDefaultTranslation } from '../../../shared/domain/translation';

export interface SchoolTranslationProps {
  locale: Locale;
  name: string;
  shortDescription?: string | null;
  overview?: string | null;
  highlights: string[];
  admissionRequirements?: string | null;
  dormitoryInfo?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface SchoolProgramProps {
  id?: string;
  level: StudyLevel;
  majorId: string | null;
  tuitionAmount: number;
  tuitionPeriod: TuitionPeriod;
  topikMin: number;
  durationMonths?: number | null;
  intakes: IntakeMonth[];
  instructionLanguage: InstructionLanguage;
  isActive: boolean;
  sortOrder: number;
  translations: { locale: Locale; name: string; description?: string | null; notes?: string | null }[];
}

export interface SchoolScholarshipProps {
  discountPercent?: number | null;
  sortOrder: number;
  translations: { locale: Locale; name: string; criteria?: string | null; benefit?: string | null }[];
}

export interface SchoolMediaProps {
  url: string;
  altText?: string | null;
  sortOrder: number;
}

export interface SchoolProps {
  slug: string;
  koreanName: string;
  regionId: string;
  city?: string | null;
  address?: string | null;
  googleMapsUrl?: string | null;
  websiteUrl?: string | null;
  ownership?: SchoolOwnership | null;
  foundedYear?: number | null;
  topTier?: SchoolTopTier | null;
  totalStudents?: number | null;
  internationalStudents?: number | null;
  hasDormitory: boolean;
  dormitoryFeeMin?: number | null;
  dormitoryFeeMax?: number | null;
  applicationFee?: number | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  isFeatured: boolean;
  featuredOrder?: number | null;
  status: ContentStatus;
  sortOrder: number;
  translations: SchoolTranslationProps[];
  programs: SchoolProgramProps[];
  scholarships: SchoolScholarshipProps[];
  media: SchoolMediaProps[];
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Annual tuition in KRW — mirrors the generated column `annual_tuition_krw`. */
export function annualTuition(amount: number, period: TuitionPeriod): number {
  return period === 'PER_TERM' ? amount * 4 : period === 'PER_SEMESTER' ? amount * 2 : amount;
}

/** Business invariants checked before any write (DB constraints are the second line). */
export function validateSchool(props: SchoolProps, currentYear: number): SchoolProps {
  const errors: string[] = [];
  if (!SLUG.test(props.slug)) errors.push('slug must be kebab-case (a-z, 0-9, -)');
  if (!props.koreanName.trim()) errors.push('koreanName is required');
  if (!assertHasDefaultTranslation(props.translations, 'name')) errors.push('Vietnamese name is required');
  if (props.foundedYear != null && (props.foundedYear < 1800 || props.foundedYear > currentYear)) errors.push('foundedYear out of range');
  if (props.dormitoryFeeMin != null && props.dormitoryFeeMax != null && props.dormitoryFeeMin > props.dormitoryFeeMax) {
    errors.push('dormitoryFeeMin must be ≤ dormitoryFeeMax');
  }
  if (props.totalStudents != null && props.internationalStudents != null && props.internationalStudents > props.totalStudents) {
    errors.push('internationalStudents must be ≤ totalStudents');
  }
  props.programs.forEach((p, i) => {
    if (p.level === 'LANGUAGE' && p.majorId) errors.push(`programs[${i}]: language programs have no major`);
    if (p.level !== 'LANGUAGE' && !p.majorId) errors.push(`programs[${i}]: major is required`);
    if (p.tuitionAmount < 0) errors.push(`programs[${i}]: tuition must be ≥ 0`);
    if (p.topikMin < 0 || p.topikMin > 6) errors.push(`programs[${i}]: TOPIK must be 0–6`);
    if (!assertHasDefaultTranslation(p.translations, 'name')) errors.push(`programs[${i}]: Vietnamese name is required`);
  });
  props.scholarships.forEach((s, i) => {
    if (s.discountPercent != null && (s.discountPercent < 0 || s.discountPercent > 100)) errors.push(`scholarships[${i}]: discount 0–100`);
    if (!assertHasDefaultTranslation(s.translations, 'name')) errors.push(`scholarships[${i}]: Vietnamese name is required`);
  });
  if (errors.length) throw new ValidationError('Invalid school', errors);

  return {
    ...props,
    // featured_order only makes sense for featured schools (DB check constraint too)
    featuredOrder: props.isFeatured ? props.featuredOrder ?? null : null,
    translations: props.translations
      .filter((t) => t.name.trim())
      .map((t) => ({ ...t, name: t.name.trim(), highlights: t.highlights.map((h) => h.trim()).filter(Boolean) })),
  };
}

/** Snapshot for the audit log (top-level fields only + names, not nested blobs). */
export function schoolAuditSnapshot(p: SchoolProps): Record<string, unknown> {
  return {
    slug: p.slug, koreanName: p.koreanName, regionId: p.regionId, topTier: p.topTier ?? null, status: p.status,
    isFeatured: p.isFeatured, featuredOrder: p.featuredOrder ?? null, ownership: p.ownership ?? null,
    names: Object.fromEntries(p.translations.map((t) => [t.locale, t.name])),
    programCount: p.programs.length, scholarshipCount: p.scholarships.length, mediaCount: p.media.length,
  };
}
