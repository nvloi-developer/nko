'use client';
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Bookmark } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { loginHref } from '@/features/auth/domain/next-path';
import { useSavedPosts } from '../../application/saved-posts-provider';
import { unfinished, type ReadingEntry } from '../../application/reading-progress';
import type { PostCard } from '../../domain/post.types';
import { postBrowserRepository } from '../../infrastructure/post.browser-repository';
import { PostCover } from '../post-cover';

/** "Đọc tiếp" (unfinished articles on this device) + "Bài đã lưu". Hidden until there is something to show. */
export function ReadingShelf() {
  const t = useTranslations('posts');
  const locale = useLocale();
  const { ids, isGuest } = useSavedPosts();
  const [resume, setResume] = useState<{ post: PostCard; r: ReadingEntry }[]>([]);

  useEffect(() => {
    const list = unfinished(2);
    if (!list.length) return;
    postBrowserRepository.cards(list.map(([id]) => id), locale)
      .then((cards) => setResume(list.flatMap(([id, r]) => { const post = cards.find((c) => c.id === id); return post ? [{ post, r }] : []; })))
      .catch(() => undefined);
  }, [locale]);

  if (!resume.length && !ids.length) return null;
  return (
    <div className="resume">
      {resume.map(({ post, r }) => (
        <Link key={post.id} href={ROUTES.post(post.slug)} className="resume-i">
          <PostCover className="pcover mini" coverUrl={post.coverUrl} stages={post.stages} categoryCode={post.category.code} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <small>{t('continue', { n: r.left })}</small>
            <b style={{ color: 'var(--heading)', fontSize: 14, lineHeight: 1.35, display: 'block' }}>{post.title}</b>
            <span className="bar"><i style={{ width: `${r.pct}%` }} /></span>
          </span>
        </Link>
      ))}
      {ids.length > 0 && (
        <Link href={isGuest ? loginHref(ROUTES.login, ROUTES.accountSaved) : ROUTES.accountSaved} className="resume-i">
          <Bookmark className="i" aria-hidden />
          <span style={{ flex: 1 }}>
            <small>{t('savedShelf')}</small>
            <b style={{ color: 'var(--heading)' }}>{t('count', { n: ids.length })}</b>
            {isGuest && <small>{t('savedLoginHint')}</small>}
          </span>
        </Link>
      )}
    </div>
  );
}
