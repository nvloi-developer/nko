'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/shared/ui/states';
import { Button } from '@/shared/ui/button';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useSalesOptions } from '@/features/admin/shared/infrastructure/sales-options';
import { awaitingReview } from '../domain/post-admin';
import { postKeys, postRepository } from '../infrastructure/post.repository';
import { PostEditor } from './post-editor';
import { PostReview } from './post-review';

/** /admin/posts/new and /admin/posts/[id]: super_admin opens a post waiting for review on the review screen first. */
export function PostPage({ id }: { id?: string }) {
  const t = useTranslations('admin.common');
  const { session } = useAdminSession();
  const isSuper = !!session?.isSuperAdmin;
  const post = useQuery({ queryKey: postKeys.one(id ?? 'new'), queryFn: () => postRepository.get(id!), enabled: !!id });
  const cats = useQuery({ queryKey: postKeys.categories, queryFn: postRepository.categories, staleTime: 5 * 60_000 });
  const options = useSalesOptions();
  const [editing, setEditing] = useState(false);

  if ((id && post.isPending) || cats.isPending || options.isPending) return <><Skeleton style={{ height: 60 }} /><Skeleton style={{ height: 520, marginTop: 16 }} /></>;
  if ((id && post.isError) || cats.isError) {
    return <div className="card" style={{ padding: 32, textAlign: 'center' }}><p className="muted">{t('loadErrorT')}</p><Button size="xs" variant="outline" onClick={() => { void post.refetch(); void cats.refetch(); }}>{t('retry')}</Button></div>;
  }
  const schools = options.data?.schools ?? [];
  const categories = cats.data ?? [];
  if (post.data && isSuper && awaitingReview(post.data) && !editing) {
    return <PostReview post={post.data} categories={categories} schools={schools} onEdit={() => setEditing(true)} />;
  }
  return <PostEditor key={post.data?.updatedAt ?? 'new'} post={post.data ?? null} categories={categories} schools={schools} isSuper={isSuper} />;
}
