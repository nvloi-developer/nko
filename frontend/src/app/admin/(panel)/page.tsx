import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { DashboardView } from '@/features/admin/dashboard/ui/dashboard-view';

export const metadata = adminMeta('dashboard');

export default function DashboardPage() {
  return <RequireAccess access="dashboard:read"><DashboardView /></RequireAccess>;
}
