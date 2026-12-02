'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { DashboardRange, DashboardSummary, TopSchool, TrendPoint } from '../domain/dashboard';

export const dashboardRepository = {
  summary: async (range: DashboardRange) => (await browserApi<DashboardSummary>(API_ROUTES.admin.dashboardSummary, { query: { range } })).data,
  trend: async () => (await browserApi<TrendPoint[]>(API_ROUTES.admin.dashboardTrend)).data,
  topSchools: async () => (await browserApi<TopSchool[]>(API_ROUTES.admin.dashboardTopSchools)).data,
};
