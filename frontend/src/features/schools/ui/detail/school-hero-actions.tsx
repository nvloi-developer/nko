'use client';
import { useTranslations } from 'next-intl';
import { Share2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { useToast } from '@/shared/ui/toast';
import { FavoriteButton } from '@/features/favorites/ui/favorite-button';
import { CompareToggle } from '@/features/school-compare/ui/compare-toggle';
import { useLeadDialog } from '@/features/leads/application/lead-dialog-provider';

export interface HeroSchool { id: string; slug: string; name: string }

/** Native share sheet when available, else copy the link. */
export function useShare() {
  const t = useTranslations();
  const toast = useToast();
  return async (title: string) => {
    const url = window.location.href;
    try {
      if (navigator.share) { await navigator.share({ title, text: t('schoolDetail.shareText'), url }); return; }
      await navigator.clipboard.writeText(url);
      toast.show(t('toast.copied'), 'success');
    } catch { /* user cancelled */ }
  };
}

export function SchoolHeroActions({ school }: { school: HeroSchool }) {
  const t = useTranslations('schoolDetail');
  const lead = useLeadDialog();
  const share = useShare();
  return (
    <div className="dacts hide-m">
      <Button size="sm" onClick={() => lead.open({ source: 'SCHOOL_DETAIL', schools: [{ id: school.id, name: school.name }] })}>{t('consult')}</Button>
      <FavoriteButton schoolId={school.id} variant="hero" withLabel />
      <CompareToggle school={school} onDark />
      <button type="button" className="btn btn-sm fav-lg" onClick={() => share(school.name)}><Share2 className="i" aria-hidden /> {t('share')}</button>
    </div>
  );
}
