import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { pickSiteMessages, type Messages } from '@/i18n/messages';
import { LOCALE_HTML_LANG, toLocale, type Locale } from '@/shared/config/i18n';
import { isProduction, publicEnv } from '@/shared/config/env';
import { ThemeProvider } from '@/features/theme/ui/theme-provider';
import { SiteProviders } from '@/features/site/ui/site-providers';
import { fontVariables } from '../fonts';
import '@/shared/ui/styles/base.css';
import '@/shared/ui/styles/tokens.css';
import '@/shared/ui/styles/components.css';
import '@/shared/ui/styles/overrides.css';
import '@/shared/ui/styles/utilities.css';
import '@/shared/ui/styles/dossier.css';
import '@/shared/ui/styles/cam-nang.css';
import '@/shared/ui/styles/radius.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: toLocale(locale), namespace: 'meta' });
  return {
    metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
    title: { default: t('titleTemplate', { page: t('home') }), template: t('titleTemplate', { page: '%s' }) },
    description: t('description'),
    applicationName: t('siteName'),
    openGraph: { siteName: t('siteName'), type: 'website', locale: LOCALE_HTML_LANG[locale as Locale] },
    robots: isProduction ? undefined : { index: false, follow: false },
    icons: { icon: '/brand/logo-nko.png' },
  };
}

export const viewport: Viewport = {
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#14130F' }, { media: '(prefers-color-scheme: dark)', color: '#14130F' }],
};

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const messages = (await getMessages()) as Messages;
  return (
    <html lang={LOCALE_HTML_LANG[locale]} className={fontVariables} suppressHydrationWarning>
      <body>
        <NextIntlClientProvider locale={locale} messages={pickSiteMessages(messages)} timeZone="Asia/Ho_Chi_Minh">
          <ThemeProvider>
            <SiteProviders>{children}</SiteProviders>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
