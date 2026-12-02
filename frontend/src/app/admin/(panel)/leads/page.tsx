import { Suspense } from 'react';
import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { LeadsView } from '@/features/admin/leads/ui/leads-view';

export const metadata = adminMeta('leads');

export default function LeadsPage() {
  return <RequireAccess access="lead:read"><Suspense><LeadsView /></Suspense></RequireAccess>;
}
