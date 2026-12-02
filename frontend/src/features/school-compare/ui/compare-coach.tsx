'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Columns3 } from 'lucide-react';
import { browserStorage } from '@/shared/lib/storage';
import { STORAGE_KEYS } from '@/shared/constants/storage-keys';
import { Button } from '@/shared/ui/button';
import { useCompare } from '../application/compare-provider';

/** One-time hint for first-time users; "Đã hiểu" is remembered. Hidden once anything is in the tray. */
export function CompareCoach() {
  const t = useTranslations('compareCoach');
  const { items, ready } = useCompare();
  const [done, setDone] = useState(true);
  useEffect(() => setDone(browserStorage.get(STORAGE_KEYS.compareCoachDone, false)), []);
  if (!ready || done || items.length) return null;
  return (
    <div className="coach" role="note">
      <div className="coach-ic"><Columns3 className="i" aria-hidden /></div>
      <div style={{ flex: 1 }}><b>{t('t')}</b><div className="small muted">{t('d')}</div></div>
      <Button variant="outline" size="xs" onClick={() => { browserStorage.set(STORAGE_KEYS.compareCoachDone, true); setDone(true); }}>{t('ok')}</Button>
    </div>
  );
}
