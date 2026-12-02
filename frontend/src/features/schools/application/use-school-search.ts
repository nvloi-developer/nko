'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import type { SchoolSearchResult } from '../domain/school.types';
import { isDefaultState, toSearchParams, type SchoolFilters } from '../domain/school-filters';
import { schoolBrowserRepository } from '../infrastructure/school.browser-repository';

/** Finder results after the first server render; keeps the previous page visible while loading (no flicker). */
export function useSchoolSearch(filters: SchoolFilters, initial?: { key: string; data: SchoolSearchResult }) {
  const locale = useLocale();
  const key = toSearchParams(filters).toString();
  return useQuery({
    queryKey: ['schools', 'search', locale, key],
    queryFn: ({ signal }) => schoolBrowserRepository.search(filters, locale, signal),
    enabled: !isDefaultState(filters),
    placeholderData: keepPreviousData,
    initialData: initial && initial.key === key ? initial.data : undefined,
  });
}
