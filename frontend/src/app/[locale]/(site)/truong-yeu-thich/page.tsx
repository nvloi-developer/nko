import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { toLocale } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { alternates } from '@/features/site/seo/alternates';
import { FavoritesView } from '@/features/favorites/ui/favorites-view';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'favorites' });
  return { title: t('title'), description: t('lead'), alternates: alternates(locale, ROUTES.favorites), robots: { index: false } };
}

export default async function FavoritesPage({ params }: Props) {
  setRequestLocale(toLocale((await params).locale));
  return <FavoritesView />;
}
