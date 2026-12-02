'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { PermissionCode } from '@/shared/constants/permissions';
import type { AdminAccount, AdminRole } from '../domain/admin-account';

export const adminRepository = {
  list: async () => (await browserApi<AdminAccount[]>(API_ROUTES.admin.admins)).data,
  get: async (id: string) => (await browserApi<AdminAccount>(API_ROUTES.admin.admin(id))).data,
  create: async (b: { email: string; fullName: string; phone: string | null; password: string; role: AdminRole; permissions: PermissionCode[] }) =>
    (await browserApi<{ id: string }>(API_ROUTES.admin.admins, { method: 'POST', body: b })).data,
  update: async (id: string, b: { fullName: string; phone: string | null; role: AdminRole; isLocked: boolean }) => { await browserApi(API_ROUTES.admin.admin(id), { method: 'PATCH', body: b }); },
  setLocked: async (id: string, isLocked: boolean) => { await browserApi(API_ROUTES.admin.adminLock(id), { method: 'PATCH', body: { isLocked } }); },
  resetPassword: async (id: string, password: string) => { await browserApi(API_ROUTES.admin.adminResetPassword(id), { method: 'POST', body: { password } }); },
  setPermissions: async (id: string, permissions: PermissionCode[]) => { await browserApi(API_ROUTES.admin.adminPermissions(id), { method: 'PUT', body: { permissions } }); },
};
export const adminsKey = ['admin', 'admins'] as const;
