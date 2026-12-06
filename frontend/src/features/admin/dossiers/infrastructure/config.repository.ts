'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { DocumentRequirement, DossierPhase, DossierStatusKind, StudyLevel, Track } from '@/shared/constants/enums';
import type { DocumentTypeRow, DossierStatus } from '../domain/dossier-admin';

const A = API_ROUTES.admin;

export type StatusPatch = Partial<Pick<DossierStatus, 'name' | 'phase' | 'forVn' | 'forKr' | 'requiresCall' | 'emailEnabled' | 'emailSubject' | 'emailBody' | 'kind' | 'isHidden' | 'guidePostId'>>;
export interface EmailTemplate { key: 'NEED_MORE' | 'ON_HOLD' | 'WITHDRAWN'; name: string; enabled: boolean; subject: string; body: string }
export interface RequirementRule { track: Track; studyLevel: StudyLevel; documentTypeId: string; requirement: DocumentRequirement }

/** Super-admin configuration: statuses + email templates, document library + requirement matrix. */
export const configRepository = {
  createStatus: async (b: { name: string; phase: DossierPhase; forVn: boolean; forKr: boolean; kind?: DossierStatusKind }) =>
    (await browserApi<{ id: string }>(A.dossierStatuses, { method: 'POST', body: b })).data,
  updateStatus: async (id: string, b: StatusPatch) => { await browserApi(A.dossierStatus(id), { method: 'PATCH', body: b }); },
  deleteStatus: async (id: string) => { await browserApi(A.dossierStatus(id), { method: 'DELETE' }); },
  reorder: async (ids: string[]) => { await browserApi(A.dossierStatusOrder, { method: 'PUT', body: { ids } }); },
  templates: async () => (await browserApi<EmailTemplate[]>(A.emailTemplates)).data,
  updateTemplate: async (key: string, b: Partial<Pick<EmailTemplate, 'enabled' | 'subject' | 'body'>>) => { await browserApi(A.emailTemplate(key), { method: 'PATCH', body: b }); },

  types: async () => (await browserApi<DocumentTypeRow[]>(A.documentTypes, { query: { all: 1 } })).data,
  createType: async (b: { name: string; guide: string | null }) => (await browserApi<{ id: string }>(A.documentTypes, { method: 'POST', body: b })).data,
  updateType: async (id: string, b: { name?: string; guide?: string | null; isActive?: boolean }) => { await browserApi(A.documentType(id), { method: 'PATCH', body: b }); },
  removeForm: async (id: string) => { await browserApi(A.documentTypeForm(id), { method: 'PUT', body: { path: null, fileName: null } }); },
  matrix: async () => (await browserApi<RequirementRule[]>(A.documentMatrix)).data,
  saveMatrix: async (rules: RequirementRule[]) => { await browserApi(A.documentMatrix, { method: 'PUT', body: { rules } }); },
};

export const emailTemplatesKey = ['admin', 'email-templates'] as const;
export const documentMatrixKey = ['admin', 'document-matrix'] as const;
