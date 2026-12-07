'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { SiteSettings } from '@/features/site-settings/domain/site-settings';

export type AdminSiteSettings = SiteSettings & { updatedAt: string };

export const siteSettingsRepository = {
  get: async () => (await browserApi<AdminSiteSettings>(API_ROUTES.admin.siteSettings)).data,
  save: async (s: SiteSettings) => (await browserApi<AdminSiteSettings>(API_ROUTES.admin.siteSettings, { method: 'PUT', body: s })).data,
};
export const siteSettingsKey = ['admin', 'site-settings'] as const;
