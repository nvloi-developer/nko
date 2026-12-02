import { Suspense } from 'react';
import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { AuditLogsView } from '@/features/admin/audit-logs/ui/audit-logs-view';

export const metadata = adminMeta('auditLogs');

export default function AuditLogsPage() {
  return <RequireAccess access="audit_log:read"><Suspense><AuditLogsView /></Suspense></RequireAccess>;
}
