'use client';
import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ExternalLink, LogOut, Menu } from 'lucide-react';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { initials } from '@/shared/lib/format';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { useAdminSession } from '../application/admin-session-provider';
import { firstAllowedHref, isNavActive, visibleNav } from '../domain/admin-nav';
import { NAV_ICONS } from './nav-icons';
import { usePendingReviews } from '@/features/admin/posts/application/use-pending-reviews';

/** CMS frame (mockup v1.3.0): charcoal sidebar built from ADMIN_NAV filtered by permission, top bar, content. */
export function AdminShell({ children }: { children: ReactNode }) {
  const t = useTranslations('admin');
  const { session, signOut } = useAdminSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const groups = visibleNav(session);
  const pending = usePendingReviews();

  return (
    <div className={`cms ${open ? 'sbopen' : ''}`}>
      <aside className="sb" aria-label={t('shell.tagline')}>
        <Link href={firstAllowedHref(session) ?? ADMIN_ROUTES.dashboard} className="logo" aria-label="NKO CMS"><BrandLogo /></Link>
        <nav>
          {groups.map((g) => (
            <div key={g.key}>
              <div className="grp">{t(`nav.${g.key}`)}</div>
              {g.items.map((i) => {
                const Icon = NAV_ICONS[i.icon];
                const on = isNavActive(i, pathname);
                return <Link key={i.key} href={i.href} className={on ? 'on' : undefined} aria-current={on ? 'page' : undefined}><Icon className="i" aria-hidden />{t(`nav.${i.key}`)}{i.key === 'posts' && pending > 0 && <span className="new" style={{ background: 'var(--warn)', color: '#fff' }} aria-label={t('nav.pendingReviews', { n: pending })}>{pending}</span>}</Link>;
              })}
            </div>
          ))}
        </nav>
        {session && (
          <div className="me">
            <b>{session.fullName}</b><br /><span>{session.email}</span><br />
            <span className="badge" style={{ marginTop: 6, background: 'rgba(255,255,255,.1)', color: '#F3EEE3' }}>{t(`roles.${session.role}`)}</span>
            <button type="button" onClick={() => void signOut()}><LogOut className="i" aria-hidden /> {t('shell.logout')}</button>
          </div>
        )}
      </aside>
      {open && <button type="button" className="cms-scrim" aria-label={t('common.close')} onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="top">
          <div className="row">
            <button type="button" className="icon-btn burger" aria-label={t('shell.openMenu')} aria-expanded={open} onClick={() => setOpen((v) => !v)}><Menu className="i" aria-hidden /></button>
            <span className="small muted hide-m">nko.vn/admin</span>
          </div>
          <div className="row">
            <a className="small bold row" style={{ gap: 6, color: 'var(--brand-ink)' }} href="/" target="_blank" rel="noopener"><ExternalLink className="i" aria-hidden /> {t('shell.viewSite')}</a>
            {session && <div className="avatar" style={{ width: 36, height: 36, fontSize: 13 }} aria-hidden>{initials(session.fullName || session.email)}</div>}
          </div>
        </header>
        <main id="main" className="content">{children}</main>
      </div>
    </div>
  );
}
