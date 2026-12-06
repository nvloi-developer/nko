'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { PostCard, PostListPage } from '../domain/post.types';

export const postBrowserRepository = {
  async page(q: { stage?: number | null; category?: string | null; page: number }, locale: string): Promise<PostListPage> {
    return (await browserApi<PostListPage>(API_ROUTES.public.posts, { query: { stage: q.stage ?? undefined, category: q.category ?? undefined, page: q.page }, locale, token: null })).data;
  },
  async suggest(q: string, locale: string, signal?: AbortSignal): Promise<PostCard[]> {
    return (await browserApi<PostCard[]>(API_ROUTES.public.postSuggest, { query: { q }, locale, signal, token: null })).data;
  },
  async cards(ids: string[], locale: string): Promise<PostCard[]> {
    if (!ids.length) return [];
    return (await browserApi<PostCard[]>(API_ROUTES.public.postCards, { query: { ids }, locale, token: null })).data;
  },
  async feedback(postId: string, helpful: boolean, reason?: string): Promise<void> {
    await browserApi<void>(API_ROUTES.public.postFeedback(postId), { method: 'POST', body: { helpful, reason }, token: null });
  },
};
