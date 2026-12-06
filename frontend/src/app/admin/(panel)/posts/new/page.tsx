import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { PostPage } from '@/features/admin/posts/ui/post-page';

export const metadata = adminMeta('postNew');

export default function NewPostPage() {
  return <RequireAccess access="post:create"><PostPage /></RequireAccess>;
}
