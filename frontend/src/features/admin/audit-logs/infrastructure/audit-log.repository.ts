'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { ADMIN_PAGE_SIZE } from '@/shared/constants/limits';
import { toApiRange } from '@/shared/lib/date-range';
import type { AuditActor, AuditLogRow } from '../domain/audit-log';

export type AuditFilterParams = Record<'actorId' | 'resource' | 'action' | 'from' | 'to', string>;

export const auditLogRepository = {
  async list(p: AuditFilterParams, page: number) {
    const r = await browserApi<AuditLogRow[]>(API_ROUTES.admin.auditLogs, {
      query: { actorId: p.actorId, resource: p.resource, action: p.action, ...toApiRange(p.from, p.to), page, pageSize: ADMIN_PAGE_SIZE },
    });
    const meta = r.meta as (typeof r.meta & { actors?: AuditActor[] }) | undefined;
    return { rows: r.data, meta, actors: meta?.actors ?? [] };
  },
};
export const auditKey = ['admin', 'audit-logs'] as const;
