import 'server-only';
import { serverApi } from '@/shared/api/server-api';
import { isApiError } from '@/shared/api/api-error';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { CACHE_TAGS } from '@/shared/constants/cache-tags';
import { PUBLIC_REVALIDATE_SECONDS } from '@/shared/constants/limits';
import type { PostCard, PostDetail, PostJourney, PostListPage } from '../domain/post.types';

const cached = (...tags: string[]) => ({ next: { tags: [CACHE_TAGS.posts, ...tags], revalidate: PUBLIC_REVALIDATE_SECONDS } });

export interface PostListQuery { stage?: number | null; category?: string | null; page?: number }

/** Server reads for Cẩm nang pages (cached; the backend revalidates `posts` on every publish/edit). */
export const postServerRepository = {
  async listPage(q: PostListQuery): Promise<PostListPage> {
    const r = await serverApi<PostListPage>(API_ROUTES.public.posts, { query: { stage: q.stage ?? undefined, category: q.category ?? undefined, page: q.page ?? 1 }, ...cached() });
    return r.data;
  },
  async journey(): Promise<PostJourney | null> {
    try {
      return (await serverApi<PostJourney>(API_ROUTES.public.postJourney, cached())).data;
    } catch {
      return null; // homepage must render even if the section cannot load
    }
  },
  async bySlug(slug: string, fromStage?: number | null): Promise<PostDetail | null> {
    try {
      return (await serverApi<PostDetail>(API_ROUTES.public.post(slug), { query: { from: fromStage ?? undefined }, ...cached(`post:${slug}`) })).data;
    } catch (e) {
      if (isApiError(e) && e.isNotFound) return null;
      throw e;
    }
  },
  async forSchool(schoolId: string): Promise<PostCard[]> {
    try {
      return (await serverApi<PostCard[]>(API_ROUTES.public.schoolPosts(schoolId), cached())).data;
    } catch {
      return [];
    }
  },
  /** Sitemap: every published Vietnamese post slug (24 per page). */
  async allSlugs(): Promise<string[]> {
    const out: string[] = [];
    for (let page = 1; page <= 50; page++) {
      const r = await serverApi<PostListPage>(API_ROUTES.public.posts, { locale: 'vi', query: { page, pageSize: 24 }, ...cached() });
      out.push(...r.data.items.map((p) => p.slug));
      if (page * 24 >= r.data.total || !r.data.items.length) break;
    }
    return out;
  },
};
