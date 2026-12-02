import { notFound } from 'next/navigation';
import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { SchoolEditView } from '@/features/admin/schools/ui/school-edit-view';

export const metadata = adminMeta('school');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Edit (school:update) or read-only view (school:read only). */
export default async function SchoolPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  return <RequireAccess access="school:read"><SchoolEditView id={id} /></RequireAccess>;
}
