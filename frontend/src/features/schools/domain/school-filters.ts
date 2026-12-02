import { DEFAULT_SORT, LEVEL_FILTERS, PROGRAM_TYPES, SCHOOL_SORTS, TOP_TIERS, TOPIK_LEVELS, type LevelFilter, type ProgramType, type SchoolSort, type TopTier } from '@/shared/constants/enums';
import { TUITION_RANGE_KEYS, type TuitionRange } from '@/shared/constants/limits';

/** Finder state = URL state (nko-frontend §5). Pure functions only — unit tested. */
export interface SchoolFilters {
  keyword: string;
  regionIds: string[];
  programTypes: ProgramType[];
  topTiers: TopTier[];
  levels: LevelFilter[];
  majorIds: string[];
  tuitionRanges: TuitionRange[];
  topikLevels: number[];
  sort: SchoolSort;
  page: number;
}

export type FilterGroupKey = 'regionIds' | 'programTypes' | 'topTiers' | 'levels' | 'majorIds' | 'tuitionRanges' | 'topikLevels';
export const FILTER_GROUPS: readonly FilterGroupKey[] = ['regionIds', 'programTypes', 'topTiers', 'levels', 'majorIds', 'tuitionRanges', 'topikLevels'];

export const EMPTY_FILTERS: SchoolFilters = {
  keyword: '', regionIds: [], programTypes: [], topTiers: [], levels: [], majorIds: [], tuitionRanges: [], topikLevels: [], sort: DEFAULT_SORT, page: 1,
};

type ParamSource = { get(name: string): string | null } | Record<string, string | string[] | undefined>;

const read = (src: ParamSource, key: string): string | null => {
  if (typeof (src as { get?: unknown }).get === 'function') return (src as { get(n: string): string | null }).get(key);
  const v = (src as Record<string, string | string[] | undefined>)[key];
  return Array.isArray(v) ? v.join(',') : (v ?? null);
};
const list = (src: ParamSource, key: string): string[] =>
  [...new Set((read(src, key) ?? '').split(',').map((s) => s.trim()).filter(Boolean))];
const oneOf = <T extends string>(values: readonly T[]) => (v: string): v is T => (values as readonly string[]).includes(v);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseFilters(src: ParamSource): SchoolFilters {
  const sort = read(src, 'sort') ?? '';
  const page = Number(read(src, 'page'));
  return {
    keyword: (read(src, 'keyword') ?? '').slice(0, 100),
    regionIds: list(src, 'regionIds').filter((v) => UUID.test(v)),
    programTypes: list(src, 'programTypes').filter(oneOf(PROGRAM_TYPES)),
    topTiers: list(src, 'topTiers').filter(oneOf(TOP_TIERS)),
    levels: list(src, 'levels').filter(oneOf(LEVEL_FILTERS)),
    majorIds: list(src, 'majorIds').filter((v) => UUID.test(v)),
    tuitionRanges: list(src, 'tuitionRanges').filter(oneOf(TUITION_RANGE_KEYS)),
    topikLevels: list(src, 'topikLevels').map(Number).filter((n) => (TOPIK_LEVELS as readonly number[]).includes(n)),
    sort: oneOf(SCHOOL_SORTS)(sort) ? sort : DEFAULT_SORT,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** Only non-default values go to the URL (clean, shareable links). */
export function toSearchParams(f: SchoolFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.keyword.trim()) p.set('keyword', f.keyword.trim());
  for (const g of FILTER_GROUPS) if (f[g].length) p.set(g, f[g].join(','));
  if (f.sort !== DEFAULT_SORT) p.set('sort', f.sort);
  if (f.page > 1) p.set('page', String(f.page));
  return p;
}

export const countActiveFilters = (f: SchoolFilters): number => FILTER_GROUPS.reduce((n, g) => n + f[g].length, 0);

/** Default state (no keyword, no filter) → the finder shows the 6 featured schools instead of a search. */
export const isDefaultState = (f: SchoolFilters): boolean => !f.keyword.trim() && countActiveFilters(f) === 0;

export function toggleValue<K extends FilterGroupKey>(f: SchoolFilters, group: K, value: SchoolFilters[K][number]): SchoolFilters {
  const cur = f[group] as (string | number)[];
  const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
  return { ...f, [group]: next, page: 1 };
}

export const clearFilters = (f: SchoolFilters): SchoolFilters => ({ ...EMPTY_FILTERS, sort: f.sort });

/** Query object for GET /public/schools. */
export const toApiQuery = (f: SchoolFilters, pageSize: number) => ({
  keyword: f.keyword.trim() || undefined,
  regionIds: f.regionIds, programTypes: f.programTypes, topTiers: f.topTiers, levels: f.levels,
  majorIds: f.majorIds, tuitionRanges: f.tuitionRanges, topikLevels: f.topikLevels,
  sort: f.sort, page: f.page, pageSize,
});
