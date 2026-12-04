'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { ADMIN_PAGE_SIZE } from '@/shared/constants/limits';
import type { LeadActivityType, LeadSource, LeadStatus, StudyLevel, Track } from '@/shared/constants/enums';
import { toApiRange } from '@/shared/lib/date-range';
import type { LeadDetail, LeadListItem, LeadSummary } from '../domain/lead-admin';

export type LeadFilterParams = Record<'tab' | 'status' | 'keyword' | 'source' | 'assigneeId' | 'track' | 'from' | 'to', string>;
export const leadQuery = (p: LeadFilterParams) => ({
  tab: p.tab || 'all', status: p.status, keyword: p.keyword, source: p.source, assigneeId: p.assigneeId, track: p.track, ...toApiRange(p.from, p.to),
});

export interface NewLeadInput { fullName: string; phone: string; email?: string; track: Track; studyLevel: StudyLevel; source: LeadSource; note?: string; assigneeId?: string | null }

export const leadRepository = {
  list: async (p: LeadFilterParams, page: number) => browserApi<LeadListItem[]>(API_ROUTES.admin.leads, { query: { ...leadQuery(p), page, pageSize: ADMIN_PAGE_SIZE } }),
  summary: async (p: LeadFilterParams) => (await browserApi<LeadSummary>(API_ROUTES.admin.leadsSummary, { query: { ...leadQuery(p), status: undefined } })).data,
  get: async (id: string) => (await browserApi<LeadDetail>(API_ROUTES.admin.lead(id))).data,
  create: async (b: NewLeadInput) => (await browserApi<{ id: string }>(API_ROUTES.admin.leads, { method: 'POST', body: b })).data,
  changeStatus: async (id: string, b: { status: LeadStatus; nextContactAt?: string; lostReason?: string }) => {
    await browserApi(API_ROUTES.admin.leadStatus(id), { method: 'PATCH', body: b });
  },
  assign: async (id: string, assigneeId: string | null) => { await browserApi(API_ROUTES.admin.leadAssignee(id), { method: 'PATCH', body: { assigneeId } }); },
  nextContact: async (id: string, nextContactAt: string | null) => { await browserApi(API_ROUTES.admin.leadNextContact(id), { method: 'PATCH', body: { nextContactAt } }); },
  addActivity: async (id: string, type: LeadActivityType, note: string) => { await browserApi(API_ROUTES.admin.leadActivities(id), { method: 'POST', body: { type, note } }); },
  saveNote: async (id: string, note: string | null) => { await browserApi(API_ROUTES.admin.leadNote(id), { method: 'PATCH', body: { note } }); },
};
export const leadsKey = ['admin', 'leads'] as const;
