'use client';
import { useTranslations } from 'next-intl';
import { Box, Home, School, User } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { useAuth } from '@/features/auth/application/auth-provider';
import { navSection } from './nav-items';

/** Mobile tab bar: Trang chủ · Trường · Gói dịch vụ · Tài khoản (v0.4). Favorites live behind ⭐ in the header. */
export function MobileTabBar() {
  const t = useTranslations();
  const sec = navSection(usePathname());
  const { status } = useAuth();
  const items = [
    { s: 'home', href: ROUTES.home, icon: Home, label: t('nav.home') },
    { s: 'schools', href: ROUTES.schools, icon: School, label: t('schoolFinder.title') },
    { s: 'packages', href: ROUTES.packages('STUDY_FROM_VN'), icon: Box, label: t('nav.packages') },
    { s: 'account', href: status === 'authenticated' ? ROUTES.account : ROUTES.login, icon: User, label: t('nav.account') },
  ] as const;
  return (
    <nav className="tabbar" aria-label={t('nav.tabLabel')}>
      {items.map(({ s, href, icon: Icon, label }) => (
        <Link key={s} href={href} className={sec === s ? 'on' : undefined} aria-current={sec === s ? 'page' : undefined}><Icon className="i" aria-hidden />{label}</Link>
      ))}
    </nav>
  );
}
