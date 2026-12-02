import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { toLocale } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { MAX_COMPARE_SCHOOLS } from '@/shared/constants/limits';
import { settle } from '@/shared/lib/settle';
import { PageHead } from '@/features/site/ui/page-head';
import { alternates } from '@/features/site/seo/alternates';
import { CompareView } from '@/features/school-compare/ui/compare-view';
import { schoolServerRepository } from '@/features/schools/infrastructure/school.server-repository';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ schools?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'compare' });
  return { title: t('title'), description: t('lead'), alternates: alternates(locale, ROUTES.compare) };
}

export default async function ComparePage({ params, searchParams }: Props) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations();
  const slugs = [...new Set((((await searchParams).schools) ?? '').split(',').map((s) => s.trim()).filter(Boolean))].slice(0, MAX_COMPARE_SCHOOLS);
  const [columns, featured] = await Promise.all([settle(schoolServerRepository.compare(slugs)), settle(schoolServerRepository.featured())]);
  return (
    <>
      <PageHead crumbs={[t('nav.schools'), t('compare.title')]} title={t('compare.title')} lead={t('compare.lead')} />
      <CompareView urlSlugs={slugs} initialColumns={columns.ok ? columns.value : []} quickAdd={featured.ok ? featured.value : []} />
    </>
  );
}
