'use client';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import type { PostCard as PostCardModel } from '../../domain/post.types';
import { postBrowserRepository } from '../../infrastructure/post.browser-repository';
import { PostCard } from '../post-card';

/** First page from the server; "Xem thêm N bài" appends the next pages in place. */
export function PostGrid({ initial, total, stage, category }: { initial: PostCardModel[]; total: number; stage: number | null; category: string | null }) {
  const t = useTranslations('posts');
  const locale = useLocale();
  const [items, setItems] = useState(initial);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const more = total - items.length;

  async function loadMore() {
    setLoading(true);
    try {
      const r = await postBrowserRepository.page({ stage, category, page: page + 1 }, locale);
      setItems((cur) => [...cur, ...r.items.filter((p) => !cur.some((c) => c.id === p.id))]);
      setPage(page + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="pgrid">{items.map((p) => <PostCard key={p.id} post={p} fromStage={stage} />)}</div>
      {more > 0 && <div className="center mt24"><Button variant="outline" onClick={() => void loadMore()} loading={loading}>{t('more', { n: more })}</Button></div>}
    </>
  );
}
