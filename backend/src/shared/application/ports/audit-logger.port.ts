import { Actor } from '../../domain/actor';
import { AuditAction } from '../../domain/constants/enums';

export const AUDIT_LOGGER = Symbol('AUDIT_LOGGER');

export interface AuditEntry {
  actor: Actor | null;
  action: AuditAction;
  resource: string;
  resourceId?: string;
  summary: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

/** Writes audit_logs inside the CURRENT transaction (same commit/rollback as the change). */
export interface AuditLogger {
  record(entry: AuditEntry): Promise<void>;
}
