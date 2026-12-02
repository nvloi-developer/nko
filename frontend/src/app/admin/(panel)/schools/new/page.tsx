import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { SchoolEditView } from '@/features/admin/schools/ui/school-edit-view';

export const metadata = adminMeta('schoolNew');

export default function NewSchoolPage() {
  return <RequireAccess access="school:create"><SchoolEditView /></RequireAccess>;
}
