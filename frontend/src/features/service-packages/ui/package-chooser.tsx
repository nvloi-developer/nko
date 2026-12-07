'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { TRACKS, type Track } from '@/shared/constants/enums';
import { ROUTES } from '@/shared/constants/routes';
import { ErrorState } from '@/shared/ui/states';
import type { ServicePackage } from '../domain/service-package.types';
import { PricingGrid } from './pricing-card';

type TrackPackages = Record<Track, ServicePackage[] | null>;

const TAB = {
  STUDY_FROM_VN: { label: 'tabVn', hint: 'vnHint' },
  MAJOR_IN_KR: { label: 'tabKr', hint: 'krHint' },
} as const;

/** Home "Chọn gói phù hợp" block: two track tabs, cards centred whatever the count (null = that track failed to load). */
export function PackageChooser({ packages }: { packages: TrackPackages }) {
  const t = useTranslations();
  const [track, setTrack] = useState<Track>('STUDY_FROM_VN');
  const list = packages[track];
  const panelId = 'pk-panel';
  return (
    <>
      <div className="seg" role="tablist" aria-label={t('packages.tabsLabel')}>
        {TRACKS.map((tr) => (
          <button
            key={tr} type="button" role="tab" id={`pk-tab-${tr}`} aria-controls={panelId} aria-selected={tr === track}
            className={tr === track ? 'on' : undefined} onClick={() => setTrack(tr)}
          >
            {t(`packages.${TAB[tr].label}`)}<small>{t(`packages.${TAB[tr].hint}`)}</small>
          </button>
        ))}
      </div>
      <div id={panelId} role="tabpanel" aria-labelledby={`pk-tab-${track}`}>
        {list ? <PricingGrid packages={list} /> : <div className="mt32"><ErrorState title={t('loadError.t')} description={t('loadError.d')} /></div>}
      </div>
      <p className="center mt32">
        <Link href={ROUTES.packages(track)} className="ulink">{t('packages.seeAll', { name: t(`packages.${TAB[track].label}`) })}</Link>
      </p>
    </>
  );
}
