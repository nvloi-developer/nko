import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { toLocale } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { settle } from '@/shared/lib/settle';
import { ErrorState } from '@/shared/ui/states';
import { alternates } from '@/features/site/seo/alternates';
import { SchoolFinder } from '@/features/schools/ui/finder/school-finder';
import { isDefaultState, parseFilters, toSearchParams } from '@/features/schools/domain/school-filters';
import { schoolServerRepository } from '@/features/schools/infrastructure/school.server-repository';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'schoolFinder' });
  return { title: t('title'), description: t('lead'), alternates: alternates(locale, ROUTES.schools) };
}

/** Server renders the first view (featured or the URL search); the client takes over for interactions. */
export default async function SchoolFinderPage({ params, searchParams }: Props) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const filters = parseFilters(await searchParams);
  const [options, featured, search] = await Promise.all([
    settle(schoolServerRepository.filterOptions()),
    settle(schoolServerRepository.featured()),
    isDefaultState(filters) ? Promise.resolve(null) : settle(schoolServerRepository.search(filters)),
  ]);
  if (!options.ok) {
    const t = await getTranslations('loadError');
    return <div className="wrap" style={{ padding: '60px 22px' }}><ErrorState title={t('t')} description={t('d')} /></div>;
  }
  return (
    <SchoolFinder
      options={options.value}
      featured={featured.ok ? featured.value : []}
      initial={search?.ok ? { key: toSearchParams(filters).toString(), data: search.value } : undefined}
    />
  );
}
