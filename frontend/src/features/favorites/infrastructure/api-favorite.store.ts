'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { SchoolCard } from '@/features/schools/domain/school.types';
import type { FavoriteStore } from '../domain/favorite-store';

/** Signed-in favorites: /public/me/favorite-schools. */
export const apiFavoriteStore: FavoriteStore & { merge(ids: string[]): Promise<number>; cards(locale: string): Promise<SchoolCard[]> } = {
  async ids() {
    return (await browserApi<string[]>(API_ROUTES.public.favoriteIds)).data;
  },
  async add(id) {
    await browserApi<void>(API_ROUTES.public.favorite(id), { method: 'PUT' });
  },
  async remove(id) {
    await browserApi<void>(API_ROUTES.public.favorite(id), { method: 'DELETE' });
  },
  async merge(ids) {
    const r = await browserApi<{ added?: number } | string[]>(API_ROUTES.public.favoritesMerge, { method: 'POST', body: { schoolIds: ids } });
    const d = r.data;
    return Array.isArray(d) ? ids.length : (d?.added ?? ids.length);
  },
  async cards(locale) {
    return (await browserApi<SchoolCard[]>(API_ROUTES.public.favorites, { locale })).data;
  },
};
