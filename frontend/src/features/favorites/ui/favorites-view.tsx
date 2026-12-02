'use client';
import { useTranslations } from 'next-intl';
import { Info, Star } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/ui/button';
import { EmptyState, ErrorState } from '@/shared/ui/states';
import { SchoolGrid } from '@/features/schools/ui/school-grid';
import { SchoolCardSkeleton } from '@/features/schools/ui/school-card';
import { PageHead } from '@/features/site/ui/page-head';
import { loginHref } from '@/features/auth/domain/next-path';
import { useFavoriteCards } from '../application/use-favorite-cards';

/** /truong-yeu-thich — same SchoolCard as everywhere; guest banner invites sign-in (favorites merge after login). */
export function FavoritesView() {
  const t = useTranslations();
  const { cards, count, isGuest, loading, error, retry } = useFavoriteCards();
  return (
    <>
      <PageHead
        crumbs={[t('favorites.title')]}
        title={<><Star className="i" aria-hidden /> {t('favorites.title')} {count !== null && <span className="badge b-brand" style={{ verticalAlign: 'middle' }}>{t('favorites.n', { n: count })}</span>}</>}
        lead={t('favorites.lead')}
      />
      <div className="wrap" style={{ padding: '26px 22px 60px' }}>
        {isGuest && !loading && (
          <div className="card row" style={{ padding: '14px 16px', marginBottom: 18, background: 'var(--info-soft)', borderColor: 'transparent' }}>
            <Info className="i" aria-hidden />
            <span className="small" style={{ flex: 1 }}>{t('favorites.guest')}</span>
            <Button variant="dark" size="sm" asChild><Link href={loginHref(ROUTES.login, ROUTES.favorites)}>{t('nav.login')}</Link></Button>
          </div>
        )}
        {loading ? (
          <div className="grid g3 sgrid" aria-busy>{Array.from({ length: 3 }, (_, i) => <SchoolCardSkeleton key={i} />)}</div>
        ) : error ? (
          <ErrorState title={t('loadError.t')} description={t('loadError.d')} action={<Button size="sm" onClick={() => void retry()}>{t('loadError.retry')}</Button>} />
        ) : cards.length ? (
          <SchoolGrid schools={cards} />
        ) : (
          <EmptyState
            icon={<Star className="i" />}
            title={t('favorites.emptyT')}
            description={t('favorites.emptyD')}
            action={<Button size="sm" asChild><Link href={ROUTES.schools}>{t('favorites.go')}</Link></Button>}
          />
        )}
      </div>
    </>
  );
}
