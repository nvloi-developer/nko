'use client';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { FavoriteButton } from '@/features/favorites/ui/favorite-button';
import { CompareToggle } from '@/features/school-compare/ui/compare-toggle';
import type { SchoolCard as SchoolCardModel } from '../domain/school.types';
import { SchoolArt } from './school-art';
import { TierBadge } from './tier-badge';
import { TuitionAmount } from './tuition-amount';

export interface SchoolCardProps {
  school: SchoolCardModel;
  /** Called when the user opens the detail (finder logs SCHOOL_SEARCH_CLICK). */
  onOpen?: (school: SchoolCardModel) => void;
  priority?: boolean;
}

/** "Menu" card of mockup v1.3.0: centred name, serif tuition left, actions right. One card everywhere. */
export function SchoolCard({ school: s, onOpen, priority }: SchoolCardProps) {
  const t = useTranslations('schoolCard');
  const href = ROUTES.school(s.slug);
  return (
    <article className="card scard">
      <div className="img">
        <SchoolArt coverUrl={s.coverUrl} koreanName={s.koreanName} priority={priority} />
        <span className="tier"><TierBadge tier={s.topTier} /></span>
        <FavoriteButton schoolId={s.id} />
        <span className="rg">{s.region.name}</span>
      </div>
      <div className="body">
        <h3><Link href={href} className="stretch" onClick={() => onOpen?.(s)}>{s.name}</Link></h3>
        <div className="kr" lang="ko">{s.koreanName}</div>
        <p className="tags">{s.highlights.join(', ')}</p>
        <div className="meta">
          <div><small>{t('from')}</small><span className="fee"><TuitionAmount krw={s.minTuitionKrw} suffix={t('perYear')} /></span></div>
          <div className="r"><small>{t('topik')}</small><b className={s.minTopik ? undefined : 'txt'}>{s.minTopik == null ? t('noData') : s.minTopik ? t('topikPlus', { n: s.minTopik }) : t('topikNone')}</b></div>
        </div>
        <div className="foot">
          <CompareToggle school={{ id: s.id, slug: s.slug, name: s.name }} />
          <Link href={href} className="btn btn-primary btn-sm" tabIndex={-1} aria-hidden onClick={() => onOpen?.(s)}>{t('detail')}</Link>
        </div>
      </div>
    </article>
  );
}

export function SchoolCardSkeleton() {
  return (
    <div className="card" style={{ overflow: 'hidden' }} aria-hidden>
      <div className="skel" style={{ height: 190, borderRadius: 0 }} />
      <div style={{ padding: 24 }}>
        <div className="skel" style={{ height: 22, width: '70%', margin: '0 auto' }} />
        <div className="skel mt8" style={{ height: 14, width: '40%', margin: '8px auto 0' }} />
        <div className="skel mt16" style={{ height: 46 }} />
      </div>
    </div>
  );
}
