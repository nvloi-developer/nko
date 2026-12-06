'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import type { PostStage } from '@/shared/constants/enums';
import type { PostJourney } from '../domain/post.types';
import { MetroLine } from './metro-line';
import { PostCover } from './post-cover';

const MIN_POSTS = 3;

/** Homepage "Hành trình du học Hàn, từng chặng một": metro tabs swap 3 posts in place (1 featured + 2 rows). */
export function HomeJourney({ data }: { data: PostJourney }) {
  const t = useTranslations('posts');
  const first = data.stages.find((s) => s.posts.length)?.stage ?? 1;
  const [stage, setStage] = useState(first);
  if (data.total < MIN_POSTS) return null;
  const counts = Object.fromEntries(data.stages.map((s) => [s.stage, s.count]));
  const posts = data.stages.find((s) => s.stage === stage)?.posts ?? [];
  const [f, ...rest] = posts;

  return (
    <section className="sec hj" aria-labelledby="hj-t">
      <div className="wrap">
        <div className="hj-head">
          <div>
            <h2 className="h2" id="hj-t">{t('homeTitle')}</h2>
            <p className="hj-sub">{t('homeSub')}</p>
          </div>
          <Link className="btn btn-out btn-sm" href={ROUTES.posts}>{t('homeAll')}</Link>
        </div>
        <MetroLine selected={stage} counts={counts} onSelect={setStage} />
        {f && (
          <div className="hj-body" aria-live="polite">
            <Link className="hj-feat" href={ROUTES.post(f.slug, stage)}>
              <PostCover coverUrl={f.coverUrl} stages={f.stages} categoryCode={f.category.code} />
              <div className="bd">
                <span className="k">{f.isPinned ? t('startStage', { n: stage }) : t('mostRead', { n: stage })}</span>
                <h3>{f.title}</h3>
                <p>{f.summary}</p>
                <span className="small muted">{f.author.nickname} · {t('minutes', { n: f.readingMinutes })}</span>
              </div>
            </Link>
            <div className="hj-list">
              {rest.map((p) => (
                <Link key={p.id} className="hj-row" href={ROUTES.post(p.slug, stage)}>
                  <span className="badge b-brand">{p.category.name}</span>
                  <b>{p.title}</b>
                  <span className="small muted">{p.author.nickname} · {t('minutes', { n: p.readingMinutes })}</span>
                </Link>
              ))}
              <Link className="hj-more" href={ROUTES.postsStage(stage)}>{t('homeStageLink', { n: stage, name: t(`stages.${stage as PostStage}`) })} <ChevronRight className="i" aria-hidden /></Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
