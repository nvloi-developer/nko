import { Suspense } from 'react';
import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { SchoolsView } from '@/features/admin/schools/ui/schools-view';

export const metadata = adminMeta('schools');

export default function SchoolsPage() {
  return <RequireAccess access="school:read"><Suspense><SchoolsView /></Suspense></RequireAccess>;
}
