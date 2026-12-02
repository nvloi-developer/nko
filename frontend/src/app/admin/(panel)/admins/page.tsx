import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { AdminsView } from '@/features/admin/admins/ui/admins-view';

export const metadata = adminMeta('admins');

export default function AdminsPage() {
  return <RequireAccess access="SUPER"><AdminsView /></RequireAccess>;
}
