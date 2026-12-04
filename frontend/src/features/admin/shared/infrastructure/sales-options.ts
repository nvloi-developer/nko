'use client';
import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';

export interface StaffOption { id: string; fullName: string; email: string; role: string }
export interface SchoolOption { id: string; name: string }

export const salesOptionsKey = ['admin', 'sales', 'options'] as const;

/** Staff (only filled for super_admin, who assigns work) and schools for the lead / dossier forms. */
export function useSalesOptions() {
  return useQuery({
    queryKey: salesOptionsKey,
    queryFn: async () => (await browserApi<{ staff: StaffOption[]; schools: SchoolOption[] }>(API_ROUTES.admin.salesOptions)).data,
    staleTime: 5 * 60_000,
  });
}
