import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { toLocale } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { alternates } from '@/features/site/seo/alternates';
import { AuthShell } from '@/features/auth/ui/auth-art';
import { siteSettingsServerRepository } from '@/features/site-settings/infrastructure/site-settings.server-repository';
import { RegisterForm } from '@/features/auth/ui/register-form';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'auth' });
  return { title: t('regT'), description: t('regD'), alternates: alternates(locale, ROUTES.register), robots: { index: false } };
}

export default async function RegisterPage({ params }: Props) {
  setRequestLocale(toLocale((await params).locale));
  const settings = await siteSettingsServerRepository.get();
  return <AuthShell settings={settings}><Suspense><RegisterForm /></Suspense></AuthShell>;
}
