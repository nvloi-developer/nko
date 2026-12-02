'use client';
import { useLocale, useTranslations } from 'next-intl';
import { LOCALE_INTL, type Locale } from '@/shared/config/i18n';
import { TUITION_RANGES, type TuitionRange } from '@/shared/constants/limits';
import type { LevelFilter } from '@/shared/constants/enums';
import { formatVndShort, krwToVnd } from '@/shared/lib/format';
import type { FilterGroupKey } from '../../domain/school-filters';
import type { SchoolFilterOptions } from '../../domain/school.types';

export interface FilterOption { value: string | number; label: string; hint?: string }
export interface FilterGroupDef { key: FilterGroupKey; title: string; hint?: string; searchable?: boolean; options: FilterOption[] }

/** Builds the 7 filter groups (labels from messages, regions/majors from the API). */
export function useFilterGroups(opts: SchoolFilterOptions): FilterGroupDef[] {
  const t = useTranslations('schoolFinder');
  const te = useTranslations('enums');
  const intl = LOCALE_INTL[useLocale() as Locale];
  const levelLabel = (l: LevelFilter) => (l === 'LANGUAGE' ? te('studyLevelFilter.LANGUAGE') : l === 'POSTGRADUATE' ? te('levelFilter.POSTGRADUATE') : te(`studyLevel.${l}`));
  const tuitionHint = (k: TuitionRange) => {
    const { min, max } = TUITION_RANGES[k];
    const lo = min ? formatVndShort(krwToVnd(min), intl) : '0 ₫';
    return max ? `≈ ${lo} – ${formatVndShort(krwToVnd(max), intl)}` : `≈ ${lo} +`;
  };
  return [
    { key: 'regionIds', title: t('region'), options: opts.regions.map((r) => ({ value: r.id, label: r.name })) },
    { key: 'programTypes', title: t('ptype'), options: opts.programTypes.map((p) => ({ value: p, label: te(`programType.${p}`) })) },
    { key: 'topTiers', title: t('tier'), hint: t('tierHint'), options: opts.topTiers.map((x) => ({ value: x, label: te(`topTier.${x}`) })) },
    { key: 'levels', title: t('level'), options: opts.levels.map((l) => ({ value: l, label: levelLabel(l) })) },
    { key: 'majorIds', title: t('major'), searchable: true, options: opts.majors.map((m) => ({ value: m.id, label: m.name })) },
    { key: 'tuitionRanges', title: t('tuition'), options: opts.tuitionRanges.map((k) => ({ value: k, label: te(`tuitionRange.${k}`), hint: tuitionHint(k) })) },
    { key: 'topikLevels', title: t('topik'), options: opts.topikLevels.map((n) => ({ value: n, label: n === 0 ? t('noTopik') : `TOPIK ${n}` })) },
  ];
}
