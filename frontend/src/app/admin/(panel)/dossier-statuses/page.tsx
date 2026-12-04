import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { StatusConfigView } from '@/features/admin/dossiers/ui/status-config-view';

export const metadata = adminMeta('dossierStatuses');

export default function DossierStatusesPage() {
  return <RequireAccess access="SUPER"><StatusConfigView /></RequireAccess>;
}
