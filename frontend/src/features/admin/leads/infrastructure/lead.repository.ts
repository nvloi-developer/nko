'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { ADMIN_PAGE_SIZE } from '@/shared/constants/limits';
import type { LeadStatus } from '@/shared/constants/enums';
import { toApiRange } from '@/shared/lib/date-range';
import type { LeadDetail, LeadListItem } from '../domain/lead-admin';

export type LeadFilterParams = Record<'keyword' | 'status' | 'track' | 'source' | 'from' | 'to', string>;
export const leadQuery = (p: LeadFilterParams) => ({ keyword: p.keyword, status: p.status, track: p.track, source: p.source, ...toApiRange(p.from, p.to) });

export const leadRepository = {
  list: async (p: LeadFilterParams, page: number) => browserApi<LeadListItem[]>(API_ROUTES.admin.leads, { query: { ...leadQuery(p), page, pageSize: ADMIN_PAGE_SIZE } }),
  get: async (id: string) => (await browserApi<LeadDetail>(API_ROUTES.admin.lead(id))).data,
  changeStatus: async (id: string, status: LeadStatus) => { await browserApi(API_ROUTES.admin.leadStatus(id), { method: 'PATCH', body: { status } }); },
  saveNote: async (id: string, note: string | null) => { await browserApi(API_ROUTES.admin.leadNote(id), { method: 'PATCH', body: { note } }); },
};
export const leadsKey = ['admin', 'leads'] as const;
