'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { PICKER_PAGE_SIZE, SCHOOL_PAGE_SIZE } from '@/shared/constants/limits';
import type { SchoolCard, SchoolCompareColumn, SchoolSearchResult } from '../domain/school.types';
import { EMPTY_FILTERS, toApiQuery, type SchoolFilters } from '../domain/school-filters';

/** Client-side reads (finder interactions, picker, guest favorites, compare page refresh). */
export const schoolBrowserRepository = {
  async search(f: SchoolFilters, locale: string, signal?: AbortSignal, pageSize = SCHOOL_PAGE_SIZE): Promise<SchoolSearchResult> {
    const r = await browserApi<SchoolCard[]>(API_ROUTES.public.schools, { query: toApiQuery(f, pageSize), locale, signal, token: null });
    return { items: r.data, total: r.meta?.total ?? r.data.length, page: r.meta?.page ?? 1, pageSize: r.meta?.pageSize ?? pageSize };
  },
  /** Picker list: all schools by name (max 50) — search narrows it down. */
  async pickerList(keyword: string, locale: string, signal?: AbortSignal): Promise<SchoolCard[]> {
    const r = await this.search({ ...EMPTY_FILTERS, keyword, sort: 'NAME_ASC' }, locale, signal, PICKER_PAGE_SIZE);
    return r.items;
  },
  async cards(ids: string[], locale: string): Promise<SchoolCard[]> {
    if (!ids.length) return [];
    const r = await browserApi<SchoolCard[]>(API_ROUTES.public.schoolCards, { query: { ids }, locale, token: null });
    return r.data;
  },
  async compare(slugs: string[], locale: string): Promise<SchoolCompareColumn[]> {
    if (slugs.length < 2) return [];
    const r = await browserApi<SchoolCompareColumn[]>(API_ROUTES.public.compare, { query: { slugs }, locale, token: null });
    return r.data;
  },
};
