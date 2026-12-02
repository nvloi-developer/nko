'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { FavoriteButton } from '@/features/favorites/ui/favorite-button';
import { CompareToggle } from '@/features/school-compare/ui/compare-toggle';
import { useLeadDialog } from '@/features/leads/application/lead-dialog-provider';
import type { HeroSchool } from './school-hero-actions';

/** Mobile sticky CTA (⭐ · + So sánh · Tư vấn trường này) rendered into the layout dock. */
export function DetailMobileCta({ school }: { school: HeroSchool }) {
  const t = useTranslations('schoolDetail');
  const lead = useLeadDialog();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById('dock-cta')), []);
  if (!slot) return null;
  return createPortal(
    <div className="dcta">
      <FavoriteButton schoolId={school.id} variant="icon" />
      <CompareToggle school={school} />
      <Button size="sm" style={{ flex: 1 }} onClick={() => lead.open({ source: 'SCHOOL_DETAIL', schools: [{ id: school.id, name: school.name }] })}>{t('consult')}</Button>
    </div>,
    slot,
  );
}
