'use client';
import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { DocumentRequirement, DossierFlag, IntakeMonth, StudyLevel, Track } from '@/shared/constants/enums';
import { ADMIN_PAGE_SIZE } from '@/shared/constants/limits';
import type { DossierDetail, DossierListItem, DossierStatus, DossierSummary } from '../domain/dossier-admin';

export type DossierFilterParams = Record<'tab' | 'phase' | 'keyword' | 'track' | 'statusId' | 'assigneeId' | 'intakeYear' | 'intakeMonth', string>;
export const dossierQuery = (p: DossierFilterParams) => ({
  tab: p.tab || 'open', phase: p.phase, keyword: p.keyword, track: p.track, statusId: p.statusId, assigneeId: p.assigneeId, intakeYear: p.intakeYear, intakeMonth: p.intakeMonth,
});

export interface IntakeInput { schoolId?: string | null; major?: string | null; intakeYear?: number | null; intakeMonth?: IntakeMonth | null }
export interface CreateDossierInput extends IntakeInput { leadId: string; track: Track; studyLevel: StudyLevel; email?: string | null }
export interface ConversionPreview { startStatus: { id: string; name: string }; documents: number; willLinkAccount: boolean }

const A = API_ROUTES.admin;
const post = async <T = unknown>(path: string, body: unknown) => (await browserApi<T>(path, { method: 'POST', body })).data;

export const dossierRepository = {
  list: async (p: DossierFilterParams, page: number) => browserApi<DossierListItem[]>(A.dossiers, { query: { ...dossierQuery(p), page, pageSize: ADMIN_PAGE_SIZE } }),
  summary: async (p: DossierFilterParams) => (await browserApi<DossierSummary>(A.dossiersSummary, { query: { ...dossierQuery(p), phase: undefined } })).data,
  get: async (id: string) => (await browserApi<DossierDetail>(A.dossier(id))).data,
  preview: async (leadId: string, track: Track, studyLevel: StudyLevel) =>
    (await browserApi<ConversionPreview>(A.dossierConversionPreview, { query: { leadId, track, studyLevel } })).data,
  create: (b: CreateDossierInput) => post<{ id: string; code: string }>(A.dossiers, b),
  changeStatus: (id: string, b: { toStatusId: string; version: number; reason?: string; called?: boolean; callNote?: string }) =>
    post<{ eventId: string; undoUntil: string; email: boolean }>(A.dossierAction(id, 'status'), b),
  undo: (id: string, eventId: string) => post(A.dossierAction(id, 'undo'), { eventId }),
  setFlag: (id: string, flag: DossierFlag, on: boolean) => post(A.dossierAction(id, 'flags'), { flag, on }),
  withdraw: (id: string, reason: string, note?: string) => post(A.dossierAction(id, 'withdraw'), { reason, ...(note ? { note } : {}) }),
  relink: (id: string, b: IntakeInput & { keepPaid: boolean }) => post<{ id: string; code: string }>(A.dossierAction(id, 'relink'), b),
  reassign: async (id: string, assigneeId: string) => { await browserApi(A.dossierAction(id, 'assignee'), { method: 'PATCH', body: { assigneeId } }); },
  linkStudent: async (id: string, studentId: string | null) => { await browserApi(A.dossierAction(id, 'student'), { method: 'PATCH', body: { studentId } }); },
  addNote: (id: string, note: string) => post(A.dossierAction(id, 'notes'), { note }),
  update: async (id: string, b: IntakeInput & { version: number; fullName?: string; phone?: string; email?: string | null }) => {
    await browserApi(A.dossier(id), { method: 'PATCH', body: b });
  },
  addDocument: (id: string, documentTypeId: string, requirement: DocumentRequirement) => post<{ id: string }>(A.dossierAction(id, 'documents'), { documentTypeId, requirement }),
  review: (id: string, docId: string, b: { approve: boolean; feedback?: string; raiseFlag?: boolean }) => post(A.dossierDocReview(id, docId), b),
};

export const dossiersKey = ['admin', 'dossiers'] as const;
export const dossierStatusesKey = ['admin', 'dossier-statuses'] as const;
export const documentTypesKey = ['admin', 'document-types'] as const;

/** Status list (with "used by" counts) — every dossier screen needs it. */
export function useDossierStatuses() {
  return useQuery({ queryKey: dossierStatusesKey, queryFn: async () => (await browserApi<DossierStatus[]>(A.dossierStatuses)).data, staleTime: 60_000 });
}
