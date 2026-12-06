'use client';
import { useQuery } from '@tanstack/react-query';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { postKeys, postRepository } from '../infrastructure/post.repository';

/** Menu badge: posts + revisions waiting for the super_admin's review (refreshes every minute). */
export function usePendingReviews(): number {
  const { session } = useAdminSession();
  const q = useQuery({
    queryKey: postKeys.counts,
    queryFn: async () => (await postRepository.list({ tab: 'IN_REVIEW', page: 1 })).counts.IN_REVIEW,
    enabled: !!session?.isSuperAdmin,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
  return q.data ?? 0;
}
