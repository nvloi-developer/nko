'use client';
import { Suspense, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, Home, Menu, School, Star, User } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { useAuth } from '@/features/auth/application/auth-provider';
import { useFavorites } from '@/features/favorites/application/favorites-provider';
import { useLeadDialog } from '@/features/leads/application/lead-dialog-provider';
import { ThemeToggle } from '@/features/theme/ui/theme-toggle';
import { LanguageSwitcher } from './language-switcher';
import { MobileMenu } from './mobile-menu';
import { navSection } from './nav-items';

/** Charcoal header: menu left, centred logo, tools right (84px; 64px on mobile with burger). */
export function SiteHeader() {
  const t = useTranslations('nav');
  const path = usePathname();
  const sec = navSection(path);
  const { status } = useAuth();
  const { ids } = useFavorites();
  const lead = useLeadDialog();
  const [menuOpen, setMenuOpen] = useState(false);
  const on = (s: typeof sec) => (sec === s ? 'on' : undefined);

  return (
    <header className="hdr">
      <div className="wrap nav">
        <nav aria-label={t('mainLabel')}>
          <ul className="menu">
            <li><Link className={on('home')} href={ROUTES.home} aria-current={sec === 'home' ? 'page' : undefined}>{t('home')}</Link></li>
            <li>
              <a className={on('packages')} href={ROUTES.packages('STUDY_FROM_VN')} aria-haspopup="true" onClick={(e) => e.preventDefault()}>{t('packages')} <ChevronDown className="i" aria-hidden /></a>
              <div className="dd">
                <Link href={ROUTES.packages('STUDY_FROM_VN')}><span className="ic"><Home className="i" aria-hidden /></span><span><b>{t('pkgVn')}</b><span>{t('pkgVnD')}</span></span></Link>
                <Link href={ROUTES.packages('MAJOR_IN_KR')}><span className="ic"><School className="i" aria-hidden /></span><span><b>{t('pkgKr')}</b><span>{t('pkgKrD')}</span></span></Link>
              </div>
            </li>
            <li><Link className={on('schools')} href={ROUTES.schools}>{t('schools')}</Link></li>
            <li><Link className={on('posts')} href={ROUTES.posts}>{t('posts')}</Link></li>
            <li><Link className={on('about')} href={ROUTES.about}>{t('about')}</Link></li>
          </ul>
        </nav>
        <Link href={ROUTES.home} className="logo center" aria-label="NKO"><BrandLogo tone="dark" /></Link>
        <div className="tools">
          <Suspense fallback={<span className="lang-btn" />}><LanguageSwitcher /></Suspense>
          <ThemeToggle />
          <Link href={ROUTES.favorites} className="icon-btn" title={t('fav')} aria-label={t('favCount', { n: ids.length })}>
            <Star className="i" aria-hidden />{ids.length > 0 && <span className="cnt">{ids.length}</span>}
          </Link>
          {status === 'authenticated'
            ? <Link href={ROUTES.account} className="icon-btn cta-desk" title={t('account')} aria-label={t('account')}><User className="i" aria-hidden /></Link>
            : <Link href={ROUTES.login} className="navlink cta-desk">{t('login')}</Link>}
          <button type="button" className="btn btn-line btn-sm cta-desk" onClick={() => lead.open({ source: 'HOME_HERO' })}>{t('book')}</button>
          <button type="button" className="icon-btn burger" aria-label={t('openMenu')} aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu className="i" aria-hidden /></button>
        </div>
      </div>
      <MobileMenu open={menuOpen} onOpenChange={setMenuOpen} />
    </header>
  );
}
