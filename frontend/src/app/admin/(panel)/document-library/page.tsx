import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { DocumentLibraryView } from '@/features/admin/dossiers/ui/document-library-view';

export const metadata = adminMeta('documentLibrary');

export default function DocumentLibraryPage() {
  return <RequireAccess access="SUPER"><DocumentLibraryView /></RequireAccess>;
}
