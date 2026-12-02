import type { Locale } from '@/shared/config/i18n';
import type { ContentStatus, InstructionLanguage, IntakeMonth, Ownership, StudyLevel, TopTier, TuitionPeriod } from '@/shared/constants/enums';

export interface AdminSchoolListItem {
  id: string;
  slug: string;
  name: string;
  koreanName: string;
  regionName: string;
  topTier: TopTier | null;
  status: ContentStatus;
  isFeatured: boolean;
  featuredOrder: number | null;
  programCount: number;
  updatedAt: string;
}

export interface SchoolTranslation {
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
export interface SchoolProgram {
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
export interface SchoolScholarship {
  discountPercent?: number | null;
  sortOrder: number;
  translations: { locale: Locale; name: string; criteria?: string | null; benefit?: string | null }[];
}
export interface SchoolMedia { url: string; altText?: string | null; sortOrder: number }

/** GET /admin/schools/:id and the body of POST/PATCH (minus id/updatedAt). */
export interface AdminSchoolRecord {
  id: string;
  updatedAt: string;
  slug: string;
  koreanName: string;
  regionId: string;
  city?: string | null;
  address?: string | null;
  googleMapsUrl?: string | null;
  websiteUrl?: string | null;
  ownership?: Ownership | null;
  foundedYear?: number | null;
  topTier?: TopTier | null;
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
  translations: SchoolTranslation[];
  programs: SchoolProgram[];
  scholarships: SchoolScholarship[];
  media: SchoolMedia[];
}
export type SaveSchoolPayload = Omit<AdminSchoolRecord, 'id' | 'updatedAt'>;

export const SCHOOL_FILTER_KEYS = ['keyword', 'regionId', 'topTier', 'status', 'isFeatured'] as const;
export const MAX_FEATURED = 6;

/** Smallest free featured slot 1..MAX_FEATURED, or null when all slots are taken. */
export function nextFeaturedOrder(taken: (number | null | undefined)[]): number | null {
  const used = new Set(taken.filter((n): n is number => typeof n === 'number'));
  for (let i = 1; i <= MAX_FEATURED; i++) if (!used.has(i)) return i;
  return null;
}
