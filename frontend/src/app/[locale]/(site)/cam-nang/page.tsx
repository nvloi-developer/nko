import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { toLocale } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { settle } from '@/shared/lib/settle';
import { ErrorState } from '@/shared/ui/states';
import { alternates } from '@/features/site/seo/alternates';
import { parseStage } from '@/features/posts/domain/post-display';
import { postServerRepository } from '@/features/posts/infrastructure/post.server-repository';
import { PostsListView } from '@/features/posts/ui/list/posts-list-view';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'posts' });
  return { title: t('listTitle'), description: t('listLead'), alternates: alternates(locale, ROUTES.posts) };
}

/** Cẩm nang list. ?chang=1..6 (stage), ?loai=<post type code>. */
export default async function PostsPage({ params, searchParams }: Props) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const sp = await searchParams;
  const stage = parseStage(sp.chang);
  const rawCat = Array.isArray(sp.loai) ? sp.loai[0] : sp.loai;
  const category = rawCat && /^[a-z][a-z0-9_]{1,30}$/.test(rawCat) ? rawCat : null;
  const r = await settle(postServerRepository.listPage({ stage, category }));
  if (!r.ok) {
    const t = await getTranslations('loadError');
    return <div className="wrap" style={{ padding: '60px 22px' }}><ErrorState title={t('t')} description={t('d')} /></div>;
  }
  return <PostsListView data={r.value} stage={stage} category={category} />;
}
