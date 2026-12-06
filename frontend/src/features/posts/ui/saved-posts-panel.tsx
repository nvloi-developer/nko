'use client';
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Bookmark } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { EmptyState, Skeleton } from '@/shared/ui/states';
import { useSavedPosts } from '../application/saved-posts-provider';
import type { PostCard as PostCardModel } from '../domain/post.types';
import { postBrowserRepository } from '../infrastructure/post.browser-repository';
import { PostCard } from './post-card';

/** Tài khoản → Đã lưu: the account's saved articles, newest save first. Unsaving removes the card right away. */
export function SavedPostsPanel() {
  const t = useTranslations('posts');
  const locale = useLocale();
  const { ids } = useSavedPosts();
  const [cards, setCards] = useState<PostCardModel[] | null>(null);
  const key = ids.join(',');

  useEffect(() => {
    let alive = true;
    const wanted = key ? key.split(',') : [];
    const known = new Set((cards ?? []).map((c) => c.id));
    if (cards && wanted.every((id) => known.has(id))) return; // only removals: filter below, no refetch
    postBrowserRepository.cards(wanted, locale)
      .then((r) => { if (alive) setCards(r); })
      .catch(() => { if (alive) setCards([]); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch only when the id set grows or the locale changes
  }, [key, locale]);

  const order = [...ids].reverse();
  const shown = (cards ?? []).filter((c) => ids.includes(c.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return (
    <div className="card" style={{ padding: 26 }}>
      <h2 style={{ fontSize: 20, color: 'var(--heading)' }}>{t('savedShelf')}</h2>
      {cards === null ? (
        <div className="pgrid mt16"><Skeleton style={{ height: 280 }} /><Skeleton style={{ height: 280 }} /></div>
      ) : shown.length ? (
        <div className="pgrid mt16">{shown.map((p) => <PostCard key={p.id} post={p} />)}</div>
      ) : (
        <div className="mt16">
          <EmptyState icon={<Bookmark aria-hidden />} title={t('savedEmptyT')} description={t('savedEmptyD')} action={<Link className="btn btn-primary btn-sm" href={ROUTES.posts}>{t('savedEmptyBtn')}</Link>} />
        </div>
      )}
    </div>
  );
}
