import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { PermissionsView } from '@/features/admin/admins/ui/permissions-view';

export const metadata = adminMeta('permissions');

export default async function AdminPermissionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequireAccess access="SUPER"><PermissionsView id={id} /></RequireAccess>;
}
