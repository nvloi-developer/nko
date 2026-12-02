'use client';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Lock } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { useAdminSession } from '../application/admin-session-provider';
import { firstAllowedHref } from '../domain/admin-nav';
import type { AccessRequirement } from '../domain/admin-session';
import { PageHeader } from './page-header';

/** Hides a button/section without the permission (UI layer of the 3-layer check — backend still decides). */
export function Can({ access, children, fallback = null }: { access: AccessRequirement; children: ReactNode; fallback?: ReactNode }) {
  const { can } = useAdminSession();
  return <>{can(access) ? children : fallback}</>;
}

/** Screen guard: direct URL without read permission → 403 view (menu already hides it). */
export function RequireAccess({ access, children }: { access: AccessRequirement; children: ReactNode }) {
  const { can } = useAdminSession();
  return can(access) ? <>{children}</> : <Forbidden />;
}

export function Forbidden() {
  const t = useTranslations('admin.forbidden');
  const { session } = useAdminSession();
  const home = firstAllowedHref(session);
  return (
    <>
      <PageHeader title={t('title')} crumb={t('crumb')} />
      <div className="card noperm">
        <div className="empty"><div className="ic"><Lock className="i" /></div></div>
        <h2 style={{ color: 'var(--heading)' }}>{home ? t('heading') : t('noneHeading')}</h2>
        <p className="muted mt8">{home ? t('desc') : t('noneDesc')}</p>
        {home && <Button variant="dark" size="sm" className="mt16" asChild><Link href={home}>{t('back')}</Link></Button>}
      </div>
    </>
  );
}
