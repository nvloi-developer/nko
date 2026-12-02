import {
  ContentStatus,
  InstructionLanguage,
  IntakeMonth,
  SchoolOwnership,
  SchoolTopTier,
  StudyLevel,
  TuitionPeriod,
} from '../../../shared/domain/constants/enums';

/** Card used by home, finder, favorites and similar schools (one shape everywhere). */
export interface SchoolCard {
  id: string;
  slug: string;
  name: string;
  koreanName: string;
  region: { id: string; code: string; name: string };
  city: string | null;
  topTier: SchoolTopTier | null;
  ownership: SchoolOwnership | null;
  logoUrl: string | null;
  coverUrl: string | null;
  isFeatured: boolean;
  minTuitionKrw: number | null;
  minTopik: number | null;
  levels: StudyLevel[];
  highlights: string[];
  shortDescription: string | null;
}

export interface SchoolProgramView {
  id: string;
  level: StudyLevel;
  major: { id: string; name: string } | null;
  name: string;
  description: string | null;
  notes: string | null;
  tuitionAmount: number;
  tuitionCurrency: string;
  tuitionPeriod: TuitionPeriod;
  annualTuitionKrw: number;
  topikMin: number;
  durationMonths: number | null;
  intakes: IntakeMonth[];
  instructionLanguage: InstructionLanguage;
}

export interface SchoolDetail extends SchoolCard {
  address: string | null;
  googleMapsUrl: string | null;
  websiteUrl: string | null;
  foundedYear: number | null;
  totalStudents: number | null;
  internationalStudents: number | null;
  hasDormitory: boolean;
  dormitoryFeeMin: number | null;
  dormitoryFeeMax: number | null;
  applicationFee: number | null;
  overview: string | null;
  admissionRequirements: string | null;
  dormitoryInfo: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  intakes: IntakeMonth[];
  programs: SchoolProgramView[];
  scholarships: { id: string; name: string; criteria: string | null; benefit: string | null; discountPercent: number | null }[];
  media: { id: string; url: string; altText: string | null }[];
  similarSchools: SchoolCard[];
  updatedAt: Date;
}

/** One column of the compare table (rows grouped Overview / Tuition & entry / Life on the frontend). */
export interface SchoolCompareColumn {
  school: SchoolCard;
  foundedYear: number | null;
  totalStudents: number | null;
  internationalStudents: number | null;
  levels: StudyLevel[];
  tuitionByLevel: Partial<Record<StudyLevel, number>>;
  topikByLevel: Partial<Record<StudyLevel, number>>;
  intakes: IntakeMonth[];
  hasDormitory: boolean;
  dormitoryFeeMin: number | null;
  dormitoryFeeMax: number | null;
  scholarshipCount: number;
}

export interface AdminSchoolListItem {
  id: string;
  slug: string;
  name: string;
  koreanName: string;
  regionName: string;
  topTier: SchoolTopTier | null;
  status: ContentStatus;
  isFeatured: boolean;
  featuredOrder: number | null;
  programCount: number;
  updatedAt: Date;
}
