import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { loadAdminMessages } from '@/i18n/messages';
import { QueryProvider } from '@/shared/api/query-provider';
import { ToastProvider } from '@/shared/ui/toast';
import { fontVariables } from '../fonts';
import '@/shared/ui/styles/base.css';
import '@/shared/ui/styles/tokens.css';
import '@/shared/ui/styles/components.css';
import '@/shared/ui/styles/overrides.css';
import '@/shared/ui/styles/utilities.css';
import '@/shared/ui/styles/dossier.css';
import '@/shared/ui/styles/cam-nang.css';
import '@/shared/ui/styles/radius.css';

export const metadata: Metadata = {
  title: { default: 'CMS NKO', template: '%s · CMS NKO' },
  robots: { index: false, follow: false },
  icons: { icon: '/brand/logo-nko.png' },
};

/** CMS root (<html>): Vietnamese only, light theme only, no website providers/analytics (nko-cms-admin §1). */
export default async function AdminRootLayout({ children }: { children: ReactNode }) {
  const messages = await loadAdminMessages();
  return (
    <html lang="vi" className={fontVariables}>
      <body>
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
          <QueryProvider>
            <ToastProvider>{children}</ToastProvider>
          </QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
