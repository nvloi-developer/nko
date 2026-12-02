import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { CatalogView } from '@/features/admin/catalog/ui/catalog-view';

export const metadata = adminMeta('regions');

export default function RegionsPage() {
  return <RequireAccess access="region:read"><CatalogView kind="region" /></RequireAccess>;
}
