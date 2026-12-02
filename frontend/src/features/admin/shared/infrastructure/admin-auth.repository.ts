'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { AdminSession } from '../domain/admin-session';

export const adminAuthRepository = {
  /** `event=login` writes the LOGIN audit row (only right after sign-in). */
  async me(event?: 'login'): Promise<AdminSession> {
    return (await browserApi<AdminSession>(API_ROUTES.admin.authMe, { query: event ? { event } : undefined })).data;
  },
};
