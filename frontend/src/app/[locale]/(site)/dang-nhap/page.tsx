import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { toLocale } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { alternates } from '@/features/site/seo/alternates';
import { AuthShell } from '@/features/auth/ui/auth-art';
import { siteSettingsServerRepository } from '@/features/site-settings/infrastructure/site-settings.server-repository';
import { LoginForm } from '@/features/auth/ui/login-form';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'auth' });
  return { title: t('loginT'), description: t('loginD'), alternates: alternates(locale, ROUTES.login), robots: { index: false } };
}

export default async function LoginPage({ params }: Props) {
  setRequestLocale(toLocale((await params).locale));
  const settings = await siteSettingsServerRepository.get();
  return <AuthShell settings={settings}><Suspense><LoginForm /></Suspense></AuthShell>;
}
