'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { Track } from '@/shared/constants/enums';
import type { AdminServicePackage, PackagePayload } from '../domain/package-form';

export const packageRepository = {
  list: async (track: Track) => (await browserApi<AdminServicePackage[]>(API_ROUTES.admin.servicePackages, { query: { track } })).data,
  create: async (p: PackagePayload) => (await browserApi<{ id: string }>(API_ROUTES.admin.servicePackages, { method: 'POST', body: p })).data,
  update: async (id: string, p: PackagePayload) => (await browserApi<{ id: string }>(API_ROUTES.admin.servicePackage(id), { method: 'PATCH', body: p })).data,
  remove: async (id: string) => { await browserApi<void>(API_ROUTES.admin.servicePackage(id), { method: 'DELETE' }); },
};
export const packagesKey = (track: Track) => ['admin', 'packages', track] as const;
