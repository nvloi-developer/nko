import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { toLocale } from '@/shared/config/i18n';
import { OnboardingForm } from '@/features/auth/ui/onboarding-form';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'auth' });
  return { title: t('obT'), robots: { index: false } };
}

export default async function OnboardingPage({ params }: Props) {
  setRequestLocale(toLocale((await params).locale));
  return <Suspense><OnboardingForm /></Suspense>;
}
