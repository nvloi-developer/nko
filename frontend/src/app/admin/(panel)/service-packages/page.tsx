import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { PackagesView } from '@/features/admin/service-packages/ui/packages-view';

export const metadata = adminMeta('packages');

export default function PackagesPage() {
  return <RequireAccess access="service_package:read"><PackagesView /></RequireAccess>;
}
