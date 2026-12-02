'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { ADMIN_PAGE_SIZE } from '@/shared/constants/limits';
import type { AdminSchoolListItem, AdminSchoolRecord, SaveSchoolPayload, SCHOOL_FILTER_KEYS } from '../domain/school-admin';

export type SchoolFilterParams = Record<(typeof SCHOOL_FILTER_KEYS)[number], string>;

/** /admin/schools — list (server filters + paging), detail, create/update (whole aggregate), featured toggle, soft delete. */
export const schoolRepository = {
  list: async (p: SchoolFilterParams, page: number) =>
    browserApi<AdminSchoolListItem[]>(API_ROUTES.admin.schools, { query: { ...p, page, pageSize: ADMIN_PAGE_SIZE } }),
  get: async (id: string) => (await browserApi<AdminSchoolRecord>(API_ROUTES.admin.school(id))).data,
  create: async (body: SaveSchoolPayload) => (await browserApi<{ id: string }>(API_ROUTES.admin.schools, { method: 'POST', body })).data,
  update: async (id: string, body: SaveSchoolPayload) => (await browserApi<{ id: string }>(API_ROUTES.admin.school(id), { method: 'PATCH', body })).data,
  setFeatured: async (id: string, isFeatured: boolean, featuredOrder: number | null) => {
    await browserApi(API_ROUTES.admin.schoolFeatured(id), { method: 'PATCH', body: { isFeatured, featuredOrder } });
  },
  remove: async (id: string) => { await browserApi<void>(API_ROUTES.admin.school(id), { method: 'DELETE' }); },
};

export const schoolsKey = ['admin', 'schools'] as const;
export const schoolKey = (id: string) => ['admin', 'school', id] as const;
