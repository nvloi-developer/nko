import { Suspense, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { getTranslations } from 'next-intl/server';
import { Topbar } from '@/features/site/ui/topbar';
import { SiteHeader } from '@/features/site/ui/site-header';
import { SiteFooter } from '@/features/site/ui/site-footer';
import { FloatingContacts } from '@/features/site/ui/floating-contacts';
import { MobileTabBar } from '@/features/site/ui/mobile-tab-bar';
import { CompareTray } from '@/features/school-compare/ui/compare-tray';
import { PageViewTracker } from '@/features/analytics/ui/page-view-tracker';
import { OnboardingGuard } from '@/features/auth/ui/onboarding-guard';
import { NavHistoryRecorder } from '@/features/site/ui/nav-history-recorder';
import { SiteDock } from '@/features/site/ui/site-dock';

const SchoolPicker = dynamic(() => import('@/features/school-compare/ui/school-picker').then((m) => m.SchoolPicker));

/** Website chrome: brass topbar, charcoal header, footer, floating contacts, bottom dock (compare tray + mobile tabs). */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations('common');
  return (
    <>
      <a href="#main" className="skip-link">{t('skipToContent')}</a>
      <Topbar />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <FloatingContacts />
      <SiteDock tray={<CompareTray />} tabs={<MobileTabBar />} />
      <SchoolPicker />
      <PageViewTracker />
      <OnboardingGuard />
      <Suspense fallback={null}><NavHistoryRecorder /></Suspense>
    </>
  );
}
