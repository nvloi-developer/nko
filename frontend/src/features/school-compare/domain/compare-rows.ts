import type { StudyLevel } from '@/shared/constants/enums';
import type { SchoolCompareColumn } from '@/features/schools/domain/school.types';

export type CompareGroup = 'overview' | 'cost' | 'life';
export type BestRule = 'min' | 'max';

/** Row definition: `raw` decides equality (diff highlight), `num` feeds the best-value badge. Display is done by the UI. */
export interface CompareRowDef {
  key: 'region' | 'tier' | 'own' | 'founded' | 'students' | 'levels' | 'feeLang' | 'feeBach' | 'topik' | 'intakes' | 'schol' | 'dorm' | 'strengths';
  group: CompareGroup;
  raw: (c: SchoolCompareColumn) => string | number | null;
  best?: BestRule;
  num?: (c: SchoolCompareColumn) => number | null;
}

const degreeFee = (c: SchoolCompareColumn) => c.tuitionByLevel.BACHELOR ?? c.tuitionByLevel.COLLEGE ?? null;
const degreeTopik = (c: SchoolCompareColumn) => c.topikByLevel.BACHELOR ?? c.topikByLevel.COLLEGE ?? null;
const LEVEL_ORDER: StudyLevel[] = ['LANGUAGE', 'COLLEGE', 'BACHELOR', 'MASTER', 'DOCTOR'];

/** COMPARE_ROWS — config, not code: add a row here and the table renders it (Open/Closed). */
export const COMPARE_ROWS: CompareRowDef[] = [
  { key: 'region', group: 'overview', raw: (c) => `${c.school.region.name}|${c.school.city ?? ''}` },
  { key: 'tier', group: 'overview', raw: (c) => c.school.topTier },
  { key: 'own', group: 'overview', raw: (c) => c.school.ownership },
  { key: 'founded', group: 'overview', raw: (c) => c.foundedYear },
  { key: 'students', group: 'overview', raw: (c) => `${c.totalStudents ?? ''}/${c.internationalStudents ?? ''}` },
  { key: 'levels', group: 'cost', raw: (c) => LEVEL_ORDER.filter((l) => c.levels.includes(l)).join(',') },
  { key: 'feeLang', group: 'cost', raw: (c) => c.tuitionByLevel.LANGUAGE ?? null, best: 'min', num: (c) => c.tuitionByLevel.LANGUAGE ?? null },
  { key: 'feeBach', group: 'cost', raw: degreeFee, best: 'min', num: degreeFee },
  { key: 'topik', group: 'cost', raw: degreeTopik, best: 'min', num: degreeTopik },
  { key: 'intakes', group: 'cost', raw: (c) => c.intakes.join(',') },
  { key: 'schol', group: 'cost', raw: (c) => c.scholarshipCount, best: 'max', num: (c) => c.scholarshipCount },
  { key: 'dorm', group: 'life', raw: (c) => `${c.hasDormitory}|${c.dormitoryFeeMin ?? ''}|${c.dormitoryFeeMax ?? ''}` },
  { key: 'strengths', group: 'life', raw: (c) => c.school.highlights.join('|') },
];
export const COMPARE_GROUPS: CompareGroup[] = ['overview', 'cost', 'life'];

export const allSame = (values: (string | number | null)[]): boolean => values.every((v) => String(v) === String(values[0]));

/** Indexes holding the best value; none when every value is equal or missing. */
export function bestIndexes(nums: (number | null)[], rule: BestRule): number[] {
  const valid = nums.filter((n): n is number => n != null);
  if (valid.length < 2 || valid.every((n) => n === valid[0])) return [];
  const best = rule === 'min' ? Math.min(...valid) : Math.max(...valid);
  return nums.flatMap((n, i) => (n === best ? [i] : []));
}
