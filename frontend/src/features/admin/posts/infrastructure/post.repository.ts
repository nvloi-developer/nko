'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { ADMIN_PAGE_SIZE } from '@/shared/constants/limits';
import type { Locale } from '@/shared/config/i18n';
import type { AdminPost, AdminPostPage, AuthorProfile, CategoryOverview, PostCategory, PostTab, SavePostPayload } from '../domain/post-admin';

export interface PostListQuery { tab: PostTab; q?: string; categoryId?: string; page: number }
export interface CategoryPayload { code: string; sortOrder: number; translations: { locale: Locale; name: string }[] }
export type AuthorProfilePayload = Omit<AuthorProfile, 'fullName'>;

export const postRepository = {
  list: async (q: PostListQuery): Promise<AdminPostPage> =>
    (await browserApi<AdminPostPage['data']>(API_ROUTES.admin.posts, { query: { tab: q.tab, q: q.q || undefined, categoryId: q.categoryId || undefined, page: q.page, pageSize: ADMIN_PAGE_SIZE } })) as unknown as AdminPostPage,
  get: async (id: string) => (await browserApi<AdminPost>(API_ROUTES.admin.post(id))).data,
  options: async (q: string) => (await browserApi<{ id: string; slug: string; title: string }[]>(API_ROUTES.admin.postOptions, { query: { q: q || undefined } })).data,
  create: async (p: SavePostPayload) => (await browserApi<{ id: string }>(API_ROUTES.admin.posts, { method: 'POST', body: p })).data,
  update: async (id: string, p: SavePostPayload) => (await browserApi<{ id: string }>(API_ROUTES.admin.post(id), { method: 'PUT', body: p })).data,
  remove: async (id: string) => { await browserApi<void>(API_ROUTES.admin.post(id), { method: 'DELETE' }); },
  discardRevision: async (id: string) => { await browserApi<void>(API_ROUTES.admin.postRevision(id), { method: 'DELETE' }); },
  approve: async (id: string) => { await browserApi(API_ROUTES.admin.postAction(id, 'approve'), { method: 'POST' }); },
  schedule: async (id: string, at: Date) => { await browserApi(API_ROUTES.admin.postAction(id, 'schedule'), { method: 'POST', body: { at: at.toISOString() } }); },
  unschedule: async (id: string) => { await browserApi(API_ROUTES.admin.postAction(id, 'unschedule'), { method: 'POST' }); },
  returnToAuthor: async (id: string, note: string) => { await browserApi(API_ROUTES.admin.postAction(id, 'return'), { method: 'POST', body: { note } }); },
  archive: async (id: string) => { await browserApi(API_ROUTES.admin.postAction(id, 'archive'), { method: 'POST' }); },
  restore: async (id: string) => { await browserApi(API_ROUTES.admin.postAction(id, 'restore'), { method: 'POST' }); },
  pin: async (id: string, pinned: boolean) => { await browserApi(API_ROUTES.admin.postAction(id, 'pin'), { method: 'PATCH', body: { pinned } }); },

  categories: async () => (await browserApi<PostCategory[]>(API_ROUTES.admin.postCategories)).data,
  overview: async () => (await browserApi<CategoryOverview>(API_ROUTES.admin.postCategoriesOverview)).data,
  createCategory: async (p: CategoryPayload) => (await browserApi<{ id: string }>(API_ROUTES.admin.postCategories, { method: 'POST', body: p })).data,
  updateCategory: async (id: string, p: CategoryPayload) => (await browserApi<{ id: string }>(API_ROUTES.admin.postCategory(id), { method: 'PUT', body: p })).data,
  removeCategory: async (id: string) => { await browserApi<void>(API_ROUTES.admin.postCategory(id), { method: 'DELETE' }); },

  authorProfile: async () => (await browserApi<AuthorProfile>(API_ROUTES.admin.authorProfile)).data,
  updateAuthorProfile: async (p: AuthorProfilePayload) => (await browserApi<AuthorProfile>(API_ROUTES.admin.authorProfile, { method: 'PATCH', body: p })).data,
};

export const postKeys = {
  all: ['admin', 'posts'] as const,
  list: (q: PostListQuery) => ['admin', 'posts', 'list', q] as const,
  counts: ['admin', 'posts', 'counts'] as const,
  one: (id: string) => ['admin', 'posts', 'one', id] as const,
  categories: ['admin', 'post-categories'] as const,
  overview: ['admin', 'post-categories', 'overview'] as const,
  author: ['admin', 'author-profile'] as const,
};
