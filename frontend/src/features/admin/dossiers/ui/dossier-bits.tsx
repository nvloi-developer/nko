'use client';
import { useTranslations } from 'next-intl';
import { Flag, Pause } from 'lucide-react';
import type { Track } from '@/shared/constants/enums';
import { cn } from '@/shared/lib/cn';
import { progressOf, statusTone, type DossierListItem, type DossierStatus } from '../domain/dossier-admin';

/** Status badge ("Đã rút" wins over the step). */
export function DossierStatusBadge({ statuses, statusId, withdrawn }: { statuses: DossierStatus[] | undefined; statusId: string; withdrawn: boolean }) {
  const t = useTranslations('admin.dossiers');
  const s = statuses?.find((x) => x.id === statusId);
  return <span className={cn('badge', statusTone(s, withdrawn))}>{withdrawn ? t('withdrawn') : s?.name ?? '…'}</span>;
}

/** Thin step bar under the badge (main path of the track). */
export function MiniBar({ statuses, track, statusId }: { statuses: DossierStatus[] | undefined; track: Track; statusId: string }) {
  if (!statuses) return null;
  const { index, total } = progressOf(statuses, track, statusId);
  return (
    <div className="minibar" title={`${index + 1}/${total}`} aria-hidden>
      {Array.from({ length: total }, (_, i) => <i key={i} className={i < index ? 'd' : i === index ? 'c' : undefined} />)}
    </div>
  );
}

export function DossierFlags({ d, small }: { d: Pick<DossierListItem, 'needMore' | 'onHold'>; small?: boolean }) {
  const t = useTranslations('admin.dossiers');
  return (
    <>
      {d.needMore && <span className={cn('flagbad', small && 'sm')}><Flag className="i" aria-hidden /> {t('flagNeed')}</span>}
      {d.onHold && <span className={cn('flagbad flagwarn', small && 'sm')}><Pause className="i" aria-hidden /> {t('flagHold')}</span>}
    </>
  );
}
