import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { POST_STAGES } from '@/shared/constants/enums';
import { OpenLeadButton } from '@/features/leads/ui/open-lead-button';
import type { PostListPage } from '../../domain/post.types';
import { MetroLine } from '../metro-line';
import { PostCard } from '../post-card';
import { PostGrid } from './post-grid';
import { PostSearch } from './post-search';
import { ReadingShelf } from './reading-shelf';

const listHref = (stage: number | null, category: string | null) => {
  const p = new URLSearchParams();
  if (stage) p.set('chang', String(stage));
  if (category) p.set('loai', category);
  const s = p.toString();
  return s ? `${ROUTES.posts}?${s}` : ROUTES.posts;
};

/** Cẩm nang list (mockup v3): search, Đọc tiếp, metro journey, post types, grid + "Kinh nghiệm chung" shelf, popular rail. */
export async function PostsListView({ data, stage, category }: { data: PostListPage; stage: number | null; category: string | null }) {
  const t = await getTranslations('posts');
  const tNav = await getTranslations('nav');
  const counts = Object.fromEntries(data.stageCounts.map((s) => [s.stage, s.count]));
  const allCount = data.categories.reduce((a, c) => a + c.count, 0);
  const start = data.startHere;

  return (
    <>
      <div className="phead">
        <div className="wrap">
          <nav className="crumb" aria-label="breadcrumb"><Link href={ROUTES.home}>{tNav('home')}</Link> / {t('title')}</nav>
          <h1>{t('listTitle')}</h1>
          <p className="lead">{t('listLead')}</p>
          <PostSearch />
        </div>
      </div>
      <div className="wrap" style={{ paddingTop: 22, paddingBottom: 60 }}>
        <ReadingShelf />
        <section className="journey" aria-labelledby="cn-journey">
          <div className="row between wrapf" style={{ alignItems: 'flex-end', gap: 10 }}>
            <div>
              <h2 className="jh" id="cn-journey">{t('whereAreYou')}</h2>
              <p className="small muted" style={{ margin: '4px 0 0' }}>{t('whereHint')}</p>
            </div>
            {stage
              ? <Link className="linkbtn" href={listHref(null, category)} scroll={false}>{t('seeAll')}</Link>
              : counts[5] ? <Link className="linkbtn" href={listHref(5, category)} scroll={false}>{t('startAt5')}</Link> : null}
          </div>
          <MetroLine selected={stage} counts={counts} hrefs={Object.fromEntries(POST_STAGES.map((s) => [s, listHref(s === stage ? null : s, category)]))} />
          {start && (
            <div className="startbox">
              <div className="grow">
                <span className="k">{stage ? t('startStage', { n: stage }) : t('startNew')}</span>
                <b>{start.title}</b>
                <span className="small">{start.author.nickname} · {t('minutes', { n: start.readingMinutes })}</span>
              </div>
              <Link className="btn btn-primary btn-sm" href={ROUTES.post(start.slug, stage)}>{t('readNow')}</Link>
            </div>
          )}
        </section>

        <div className="chips" role="toolbar" aria-label={t('typesLabel')} style={{ marginTop: 22 }}>
          <Link className={`chip ${!category ? 'on' : ''}`} href={listHref(stage, null)} scroll={false}>{t('all')} <b>{allCount}</b></Link>
          {data.categories.map((c) => (
            c.count
              ? <Link key={c.code} className={`chip ${category === c.code ? 'on' : ''}`} href={listHref(stage, c.code)} scroll={false}>{c.name} <b>{c.count}</b></Link>
              : <span key={c.code} className="chip" aria-disabled style={{ opacity: 0.45 }}>{c.name} <b>0</b></span>
          ))}
        </div>

        <div className="lsplit">
          <div>
            {data.items.length
              ? <PostGrid key={`${stage}-${category}`} initial={data.items} total={data.total} stage={stage} category={category} />
              : (
                <div className="card" style={{ padding: 28, textAlign: 'center' }}>
                  <b>{t('emptyT')}</b>
                  <p className="small muted">{t('emptyD')}</p>
                  {category && <Link className="btn btn-out btn-sm mt8" href={listHref(stage, null)}>{t('emptyAll')}</Link>}
                </div>
              )}
            {stage !== null && data.general.length > 0 && (
              <div className="shelf">
                <div className="row between"><h3>{t('general')}</h3><span className="small muted">{t('generalHint')}</span></div>
                <div className="shelf-row">{data.general.map((p) => <PostCard key={p.id} post={p} />)}</div>
              </div>
            )}
          </div>
          {data.popular.length > 0 && (
            <aside>
              <div className="card" style={{ padding: 18 }}>
                <b style={{ color: 'var(--heading)' }}>{t('popular')}</b>
                <ol className="popular mt8">
                  {data.popular.map((p) => (
                    <li key={p.id}><Link href={ROUTES.post(p.slug)}><b>{p.title}</b><small>{p.category.name} · {t('minutesShort', { n: p.readingMinutes })}</small></Link></li>
                  ))}
                </ol>
              </div>
            </aside>
          )}
        </div>

        <div className="askbox mt32">
          <div><h3>{t('askT')}</h3><p>{t('askD')}</p></div>
          <OpenLeadButton context={{ source: 'BLOG_POST' }}>{t('askBtn')}</OpenLeadButton>
        </div>
      </div>
    </>
  );
}
