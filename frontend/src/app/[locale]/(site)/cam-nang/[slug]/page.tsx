import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { MessageCircle, ShieldCheck, Zap } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { LOCALE_INTL, toLocale } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import type { PostStage } from '@/shared/constants/enums';
import { formatDate } from '@/shared/lib/format';
import { absoluteUrl, localizedPath } from '@/features/site/seo/alternates';
import { PostBackButton } from '@/features/posts/ui/article/post-back-button';
import { TrackOnMount } from '@/features/analytics/ui/track-on-mount';
import { schoolServerRepository } from '@/features/schools/infrastructure/school.server-repository';
import { currentStage, parseStage } from '@/features/posts/domain/post-display';
import { blockSchoolIds, tocOf } from '@/features/posts/domain/post-toc';
import { postServerRepository } from '@/features/posts/infrastructure/post.server-repository';
import { ArticleLeadButton, ArticleProvider } from '@/features/posts/ui/article/article-context';
import { ArticleShell } from '@/features/posts/ui/article/article-shell';
import { HelpfulBox } from '@/features/posts/ui/article/helpful-box';
import { PostBody } from '@/features/posts/ui/article/post-body';
import { AuthorAvatar } from '@/features/posts/ui/author-avatar';
import { MetroLine } from '@/features/posts/ui/metro-line';
import { PostCard } from '@/features/posts/ui/post-card';
import { PostCover } from '@/features/posts/ui/post-cover';

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = toLocale(raw);
  setRequestLocale(locale);
  const p = await postServerRepository.bySlug(slug);
  if (!p) return {};
  const path = ROUTES.post(slug);
  // hreflang only for languages the post really exists in (no fallback)
  const languages = Object.fromEntries(p.locales.map((l) => [l, localizedPath(l, path)]));
  return {
    title: p.title,
    description: p.summary,
    alternates: { canonical: localizedPath(locale, path), languages: { ...languages, ...(p.locales.includes('vi') ? { 'x-default': localizedPath('vi', path) } : {}) } },
    openGraph: { type: 'article', title: p.title, description: p.summary, images: p.coverUrl ? [p.coverUrl] : undefined, publishedTime: p.publishedAt ?? undefined, modifiedTime: p.updatedAt },
  };
}

/** Cẩm nang article (mockup v3): metro position, quick answers, interactive blocks, author card, next station. */
export default async function PostPage({ params, searchParams }: Props) {
  const { locale: raw, slug } = await params;
  const locale = toLocale(raw);
  setRequestLocale(locale);
  const from = parseStage((await searchParams).tu);
  const p = await postServerRepository.bySlug(slug, from);
  if (!p) notFound();
  const t = await getTranslations('posts');
  const schools = await schoolServerRepository.cards(blockSchoolIds(p.body));
  const stage = currentStage(p.stages, from);
  const toc = tocOf(p.body);
  const updated = formatDate(p.updatedAt, LOCALE_INTL[locale]);
  const a = p.author;
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.summary,
    datePublished: p.publishedAt ?? undefined, dateModified: p.updatedAt, image: p.coverUrl ?? undefined, inLanguage: locale,
    author: { '@type': 'Person', name: a.nickname, jobTitle: a.title ?? undefined },
    publisher: { '@type': 'Organization', name: 'NKO' },
    mainEntityOfPage: absoluteUrl(localizedPath(locale, ROUTES.post(p.slug))),
  };
  const nextLabel = p.next
    ? p.next.viaStage ? t('nextStation', { n: p.next.viaStage, name: t(`stages.${p.next.viaStage as PostStage}`) }) : p.next.stages.length ? p.next.category.name : t('general')
    : '';

  const header = (
    <>
      <PostBackButton />
      <nav className="crumb" aria-label="breadcrumb">
        <Link href={ROUTES.posts}>{t('title')}</Link> › {stage ? <Link href={ROUTES.postsStage(stage)}>{t('stageCrumb', { n: stage, name: t(`stages.${stage as PostStage}`) })}</Link> : t('general')}
      </nav>
      {p.stages.length > 0 && (
        <div className="row" style={{ gap: 10, margin: '6px 0 10px' }}>
          <MetroLine selected={p.stages} mini />
          <span className="xs muted">{p.stages.length > 1 ? t('inStages', { n: p.stages.length }) : t('stageOf', { n: stage ?? p.stages[0] })}</span>
        </div>
      )}
      <span className="badge b-brand">{p.category.name}</span>
      <h1>{p.title}</h1>
      <div className="ameta">
        <span className="who"><AuthorAvatar author={a} /><span><b>{a.nickname}</b>{a.title ? ` · ${a.title}` : ''}</span></span>
        <span className="verified"><ShieldCheck className="i" aria-hidden /> {t('verified')}</span>
        <span>{t('updated', { date: updated })}</span>
        <span>{t('minutes', { n: p.readingMinutes })}</span>
      </div>
      {p.quickAnswers.length > 0 && (
        <div className="quick"><div className="k"><Zap className="i" aria-hidden /> {t('quick')}</div><ul>{p.quickAnswers.map((q, i) => <li key={i}>{q}</li>)}</ul></div>
      )}
      {p.coverUrl && <PostCover className="pcover acover" coverUrl={p.coverUrl} stages={p.stages} categoryCode={p.category.code} alt={p.title} priority />}
    </>
  );

  const footer = (
    <>
      <HelpfulBox postId={p.id} />
      <div className="authorc">
        <AuthorAvatar author={a} large />
        <div className="grow">
          <b>{a.nickname}</b>
          <small>{[a.title, a.years ? t('years', { n: a.years }) : null].filter(Boolean).join(' · ')}</small>
          <small>{t('askAuthorHint', { name: a.nickname })}</small>
        </div>
        <ArticleLeadButton toAuthor><MessageCircle className="i" aria-hidden /> {t('askAuthor', { name: a.nickname })}</ArticleLeadButton>
      </div>
      {p.next && (
        <Link className="nextc" href={ROUTES.post(p.next.slug, p.next.viaStage)}>
          <PostCover coverUrl={p.next.coverUrl} stages={p.next.stages} categoryCode={p.next.category.code} />
          <div className="bd"><span className="k">{nextLabel}</span><b>{p.next.title}</b><span className="small muted">{p.next.author.nickname} · {t('minutes', { n: p.next.readingMinutes })}</span></div>
        </Link>
      )}
      {p.related.length > 0 && (
        <>
          <h3 className="mt32" style={{ fontFamily: 'var(--fd)', fontWeight: 500, fontSize: 22, color: 'var(--heading)' }}>{t('sameType', { name: p.category.name })}</h3>
          <div className="pgrid mt16">{p.related.map((r) => <PostCard key={r.id} post={r} />)}</div>
        </>
      )}
    </>
  );

  return (
    <ArticleProvider post={{ id: p.id, title: p.title, author: a.nickname }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <TrackOnMount type="POST_VIEW" postId={p.id} />
      <ArticleShell
        postId={p.id} title={p.title} minutes={p.readingMinutes} toc={toc} linkedPosts={p.linkedPosts}
        header={header}
        body={<PostBody doc={p.body} postId={p.id} schools={schools} labels={{ tip: t('tip') }} />}
        footer={footer}
      />
    </ArticleProvider>
  );
}
