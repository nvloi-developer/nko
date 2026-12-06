import 'server-only';
import { serverApi } from '@/shared/api/server-api';
import { isApiError } from '@/shared/api/api-error';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { CACHE_TAGS } from '@/shared/constants/cache-tags';
import { FEATURED_SCHOOLS_LIMIT, PUBLIC_REVALIDATE_SECONDS, SCHOOL_PAGE_SIZE, SITEMAP_PAGE_SIZE } from '@/shared/constants/limits';
import type { SchoolCard, SchoolCompareColumn, SchoolDetail, SchoolFilterOptions, SchoolSearchResult } from '../domain/school.types';
import { toApiQuery, type SchoolFilters } from '../domain/school-filters';

const cached = (...tags: string[]) => ({ next: { tags, revalidate: PUBLIC_REVALIDATE_SECONDS } });

/** Server-side reads for public pages (cached, revalidated by the backend on CMS edits). */
export const schoolServerRepository = {
  async featured(): Promise<SchoolCard[]> {
    const r = await serverApi<SchoolCard[]>(API_ROUTES.public.featuredSchools, { query: { limit: FEATURED_SCHOOLS_LIMIT }, ...cached(CACHE_TAGS.schools) });
    return r.data;
  },
  async search(f: SchoolFilters): Promise<SchoolSearchResult> {
    const r = await serverApi<SchoolCard[]>(API_ROUTES.public.schools, { query: toApiQuery(f, SCHOOL_PAGE_SIZE), ...cached(CACHE_TAGS.schools) });
    return { items: r.data, total: r.meta?.total ?? r.data.length, page: r.meta?.page ?? 1, pageSize: r.meta?.pageSize ?? SCHOOL_PAGE_SIZE };
  },
  async bySlug(slug: string): Promise<SchoolDetail | null> {
    try {
      const r = await serverApi<SchoolDetail>(API_ROUTES.public.school(slug), cached(CACHE_TAGS.schools, `school:${slug}`));
      return r.data;
    } catch (e) {
      if (isApiError(e) && e.isNotFound) return null;
      throw e;
    }
  },
  /** Cards by id (school blocks inside Cẩm nang articles). Unpublished ids are dropped. */
  async cards(ids: string[]): Promise<SchoolCard[]> {
    if (!ids.length) return [];
    try {
      return (await serverApi<SchoolCard[]>(API_ROUTES.public.schoolCards, { query: { ids }, ...cached(CACHE_TAGS.schools) })).data;
    } catch {
      return [];
    }
  },
  async compare(slugs: string[]): Promise<SchoolCompareColumn[]> {
    if (slugs.length < 2) return [];
    const r = await serverApi<SchoolCompareColumn[]>(API_ROUTES.public.compare, { query: { slugs }, ...cached(CACHE_TAGS.schools) });
    return r.data;
  },
  /** Every published slug (sitemap). Walks the public list 50 at a time. */
  async allSlugs(): Promise<string[]> {
    const out: string[] = [];
    for (let page = 1; page <= 40; page++) {
      const r = await serverApi<SchoolCard[]>(API_ROUTES.public.schools, { locale: 'vi', query: { page, pageSize: SITEMAP_PAGE_SIZE, sort: 'NAME_ASC' }, ...cached(CACHE_TAGS.schools) });
      out.push(...r.data.map((s) => s.slug));
      if (!r.meta || page * SITEMAP_PAGE_SIZE >= r.meta.total || r.data.length === 0) break;
    }
    return out;
  },
  async filterOptions(): Promise<SchoolFilterOptions> {
    const r = await serverApi<SchoolFilterOptions>(API_ROUTES.public.schoolFilters, cached(CACHE_TAGS.catalog));
    return r.data;
  },
};
