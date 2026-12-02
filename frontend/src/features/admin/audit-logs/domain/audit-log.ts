import type { AuditAction } from '@/shared/constants/enums';

export interface AuditLogRow {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  action: AuditAction;
  resource: string;
  resourceId: string | null;
  summary: string;
  changes: { before: Record<string, unknown> | null; after: Record<string, unknown> | null } | null;
  ipAddress: string | null;
  createdAt: string;
}
export interface AuditActor { id: string; email: string; fullName: string }

export const AUDIT_RESOURCES = ['school', 'major', 'region', 'service_package', 'lead', 'student', 'admin', 'permission', 'auth'] as const;
export type AuditResource = (typeof AUDIT_RESOURCES)[number];
export const isAuditResource = (v: string): v is AuditResource => (AUDIT_RESOURCES as readonly string[]).includes(v);
export const AUDIT_FILTER_KEYS = ['actorId', 'resource', 'action', 'from', 'to'] as const;

export const ACTION_TONE: Record<AuditAction, string> = {
  CREATE: 'b-ok', UPDATE: 'b-info', DELETE: 'b-danger', RESTORE: 'b-ok', STATUS_CHANGE: 'b-warn', EXPORT: '', PERMISSION_CHANGE: 'b-brand', LOGIN: '',
};

/** Field-level rows for the before → after box (backend already stores only changed keys). */
export function diffRows(c: AuditLogRow['changes']): { field: string; before: string; after: string }[] {
  if (!c) return [];
  const keys = [...new Set([...Object.keys(c.before ?? {}), ...Object.keys(c.after ?? {})])];
  const show = (v: unknown) => (v === undefined || v === null || v === '' ? '∅' : typeof v === 'object' ? JSON.stringify(v) : String(v));
  return keys.map((k) => ({ field: k, before: show(c.before?.[k]), after: show(c.after?.[k]) }));
}
