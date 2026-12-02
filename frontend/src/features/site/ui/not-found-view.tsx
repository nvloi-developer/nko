import { useTranslations } from 'next-intl';
import { Compass } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/states';

/** 404 inside the site shell: always offers a way back (home / school finder). */
export function NotFoundView() {
  const t = useTranslations('notFound');
  return (
    <div className="wrap" style={{ padding: '70px 22px 90px', maxWidth: 720 }}>
      <EmptyState
        icon={<Compass className="i" />}
        title={<span style={{ fontSize: 30 }}>{t('title')}</span>}
        description={t('desc')}
        action={<div className="row" style={{ justifyContent: 'center', gap: 10 }}><Button asChild><Link href={ROUTES.home}>{t('home')}</Link></Button><Button variant="outline" asChild><Link href={ROUTES.schools}>{t('schools')}</Link></Button></div>}
      />
    </div>
  );
}
