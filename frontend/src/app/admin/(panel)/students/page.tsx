import { Suspense } from 'react';
import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { StudentsView } from '@/features/admin/students/ui/students-view';

export const metadata = adminMeta('students');

export default function StudentsPage() {
  return <RequireAccess access="student:read"><Suspense><StudentsView /></Suspense></RequireAccess>;
}
