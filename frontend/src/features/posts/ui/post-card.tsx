'use client';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import type { PostCard as PostCardModel } from '../domain/post.types';
import { AuthorAvatar } from './author-avatar';
import { PostCover } from './post-cover';
import { SavePostButton } from './save-post-button';

/** Article card: generated/photo cover with post type, title (whole card clickable), author · minutes, bookmark. */
export function PostCard({ post: p, fromStage }: { post: PostCardModel; fromStage?: number | null }) {
  const t = useTranslations('posts');
  return (
    <article className="pcard">
      <PostCover coverUrl={p.coverUrl} stages={p.stages} categoryCode={p.category.code}>
        <span className="badge">{p.category.name}</span>
        {!p.stages.length && <span className="gen">{t('general')}</span>}
      </PostCover>
      <div className="bd">
        <h3><Link href={ROUTES.post(p.slug, fromStage)} className="stretch">{p.title}</Link></h3>
        <p>{p.summary}</p>
        <div className="ft">
          <AuthorAvatar author={p.author} />
          <span>{p.author.nickname}</span>
          <span>· {t('minutes', { n: p.readingMinutes })}</span>
          <span className="sp" />
          <SavePostButton postId={p.id} />
        </div>
      </div>
    </article>
  );
}
