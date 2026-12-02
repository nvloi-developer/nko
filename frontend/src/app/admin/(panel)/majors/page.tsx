import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { CatalogView } from '@/features/admin/catalog/ui/catalog-view';

export const metadata = adminMeta('majors');

export default function MajorsPage() {
  return <RequireAccess access="major:read"><CatalogView kind="major" /></RequireAccess>;
}
