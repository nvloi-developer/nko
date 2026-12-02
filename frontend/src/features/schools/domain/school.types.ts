import type {
  InstructionLanguage, IntakeMonth, LevelFilter, Ownership, ProgramType, SchoolSort, StudyLevel, TopTier, TuitionPeriod,
} from '@/shared/constants/enums';
import type { TuitionRange } from '@/shared/constants/limits';

// Read models returned by the NestJS public API (backend schools/application/school.read-models.ts).

export interface SchoolCard {
  id: string;
  slug: string;
  name: string;
  koreanName: string;
  region: { id: string; code: string; name: string };
  city: string | null;
  topTier: TopTier | null;
  ownership: Ownership | null;
  logoUrl: string | null;
  coverUrl: string | null;
  isFeatured: boolean;
  minTuitionKrw: number | null;
  minTopik: number | null;
  levels: StudyLevel[];
  highlights: string[];
  shortDescription: string | null;
}

export interface SchoolProgram {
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

export interface SchoolScholarship {
  id: string;
  name: string;
  criteria: string | null;
  benefit: string | null;
  discountPercent: number | null;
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
  programs: SchoolProgram[];
  scholarships: SchoolScholarship[];
  media: { id: string; url: string; altText: string | null }[];
  similarSchools: SchoolCard[];
  updatedAt: string;
}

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

export interface NamedOption {
  id: string;
  key: string;
  name: string;
}

export interface SchoolFilterOptions {
  regions: NamedOption[];
  majors: NamedOption[];
  programTypes: ProgramType[];
  topTiers: TopTier[];
  levels: LevelFilter[];
  tuitionRanges: TuitionRange[];
  topikLevels: number[];
  sorts: SchoolSort[];
}

export interface SchoolSearchResult {
  items: SchoolCard[];
  total: number;
  page: number;
  pageSize: number;
}
