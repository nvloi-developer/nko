import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';

/** Centred page header with breadcrumb (mockup .phead). */
export function PageHead({ crumbs, title, lead, children }: { crumbs: ReactNode[]; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  const t = useTranslations('nav');
  return (
    <div className="phead">
      <div className="wrap">
        <nav className="crumb" aria-label="breadcrumb"><Link href={ROUTES.home}>{t('home')}</Link>{crumbs.map((c, i) => <span key={i}> / {c}</span>)}</nav>
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
        {children}
      </div>
    </div>
  );
}
