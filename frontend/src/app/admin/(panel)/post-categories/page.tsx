import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { CategoriesView } from '@/features/admin/posts/ui/categories-view';

export const metadata = adminMeta('postCategories');

export default function PostCategoriesPage() {
  return <RequireAccess access="SUPER"><CategoriesView /></RequireAccess>;
}
