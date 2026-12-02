'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { CatalogItem, CatalogKind, CatalogPayload } from '../domain/catalog';

const list = (k: CatalogKind) => (k === 'major' ? API_ROUTES.admin.majors : API_ROUTES.admin.regions);
const one = (k: CatalogKind, id: string) => (k === 'major' ? API_ROUTES.admin.major(id) : API_ROUTES.admin.region(id));

export const catalogRepository = {
  list: async (k: CatalogKind) => (await browserApi<CatalogItem[]>(list(k))).data,
  create: async (k: CatalogKind, p: CatalogPayload) => (await browserApi<CatalogItem>(list(k), { method: 'POST', body: p })).data,
  update: async (k: CatalogKind, id: string, p: CatalogPayload) => (await browserApi<CatalogItem>(one(k, id), { method: 'PATCH', body: p })).data,
  remove: async (k: CatalogKind, id: string) => { await browserApi<void>(one(k, id), { method: 'DELETE' }); },
};

export const catalogKey = (k: CatalogKind) => ['admin', 'catalog', k] as const;
