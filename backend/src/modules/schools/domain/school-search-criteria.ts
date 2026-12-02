import {
  LevelFilter,
  ProgramType,
  SchoolSort,
  SchoolTopTier,
  StudyLevel,
  TUITION_RANGES,
  TuitionRange,
} from '../../../shared/domain/constants/enums';
import { Locale } from '../../../shared/domain/constants/enums';

export interface SchoolSearchInput {
  keyword?: string;
  regionIds?: string[];
  programTypes?: ProgramType[];
  topTiers?: SchoolTopTier[];
  levels?: LevelFilter[];
  majorIds?: string[];
  tuitionRanges?: TuitionRange[];
  topikLevels?: number[];
  sort?: SchoolSort;
  page: number;
  pageSize: number;
  locale: Locale;
}

/** Program-level conditions must all match the SAME program (one EXISTS). */
export interface ProgramCriteria {
  levels: StudyLevel[];
  programTypes: ProgramType[];
  majorIds: string[];
  tuitionBands: { min: number | null; max: number | null }[];
  topikLevels: number[];
}

export interface SchoolSearchCriteria {
  keyword: string | null;
  regionIds: string[];
  topTiers: SchoolTopTier[];
  program: ProgramCriteria;
  hasProgramFilter: boolean;
  sort: SchoolSort;
  page: number;
  pageSize: number;
  locale: Locale;
}

const LEVEL_MAP: Record<LevelFilter, StudyLevel[]> = {
  LANGUAGE: [StudyLevel.LANGUAGE],
  COLLEGE: [StudyLevel.COLLEGE],
  BACHELOR: [StudyLevel.BACHELOR],
  POSTGRADUATE: [StudyLevel.MASTER, StudyLevel.DOCTOR], // "Sau ĐH" = Thạc sỹ + Tiến sỹ
};

const uniq = <T>(a: readonly T[] | undefined): T[] => [...new Set(a ?? [])];

/** Pure translation of the finder query into search criteria (unit-tested, no DB). */
export function buildSchoolSearchCriteria(input: SchoolSearchInput): SchoolSearchCriteria {
  const program: ProgramCriteria = {
    levels: uniq((input.levels ?? []).flatMap((l) => LEVEL_MAP[l])),
    programTypes: uniq(input.programTypes),
    majorIds: uniq(input.majorIds),
    tuitionBands: uniq(input.tuitionRanges).map((r) => ({ ...TUITION_RANGES[r] })),
    topikLevels: uniq(input.topikLevels).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6),
  };
  const hasProgramFilter =
    program.levels.length + program.programTypes.length + program.majorIds.length +
      program.tuitionBands.length + program.topikLevels.length > 0;
  const keyword = input.keyword?.trim().slice(0, 100) || null;
  return {
    keyword,
    regionIds: uniq(input.regionIds),
    topTiers: uniq(input.topTiers),
    program,
    hasProgramFilter,
    sort: input.sort ?? SchoolSort.RELEVANCE,
    page: input.page,
    pageSize: input.pageSize,
    locale: input.locale,
  };
}

/** True when nothing is typed/selected → the finder shows the featured schools instead. */
export const isEmptySearch = (c: SchoolSearchCriteria): boolean =>
  !c.keyword && !c.regionIds.length && !c.topTiers.length && !c.hasProgramFilter;

/** In-memory matcher used by tests and as the executable spec of the SQL in PrismaSchoolSearchReader. */
export interface ProgramFacts {
  level: StudyLevel;
  programType: ProgramType;
  majorId: string | null;
  annualTuitionKrw: number;
  topikMin: number;
  isActive: boolean;
}
export function programMatches(p: ProgramFacts, c: ProgramCriteria): boolean {
  if (!p.isActive) return false;
  if (c.levels.length && !c.levels.includes(p.level)) return false;
  if (c.programTypes.length && !c.programTypes.includes(p.programType)) return false;
  if (c.majorIds.length && (!p.majorId || !c.majorIds.includes(p.majorId))) return false;
  if (c.topikLevels.length && !c.topikLevels.includes(p.topikMin)) return false; // exact level match
  if (
    c.tuitionBands.length &&
    !c.tuitionBands.some((b) => (b.min === null || p.annualTuitionKrw >= b.min) && (b.max === null || p.annualTuitionKrw < b.max))
  ) return false;
  return true;
}
