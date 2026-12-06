import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { PostPage } from '@/features/admin/posts/ui/post-page';

export const metadata = adminMeta('post');

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequireAccess access="post:read"><PostPage id={id} /></RequireAccess>;
}
