import { Suspense } from 'react';
import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { PostsView } from '@/features/admin/posts/ui/posts-view';

export const metadata = adminMeta('posts');

export default function PostsPage() {
  return <RequireAccess access="post:read"><Suspense><PostsView /></Suspense></RequireAccess>;
}
