'use client';
import { Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { useFavorites } from '../application/favorites-provider';

type Variant = 'card' | 'hero' | 'icon' | 'outline';

/** ⭐ toggle used on cards, detail hero, mobile CTA and compare footer. Store-agnostic (guest or account). */
export function FavoriteButton({ schoolId, variant = 'card', withLabel, className }: { schoolId: string; variant?: Variant; withLabel?: boolean; className?: string }) {
  const t = useTranslations('schoolCard');
  const { isFavorite, toggle } = useFavorites();
  const on = isFavorite(schoolId);
  const label = on ? t('favRemove') : t('favAdd');
  const cls = { card: 'fav', hero: 'btn btn-sm fav-lg', icon: 'icon-btn', outline: 'btn btn-xs btn-out w-full mt8' }[variant];
  return (
    <button
      type="button"
      className={cn(cls, on && (variant === 'card' || variant === 'hero' ? 'on' : 'fav-on'), className)}
      aria-pressed={on}
      aria-label={withLabel ? undefined : label}
      title={label}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); void toggle(schoolId); }}
    >
      <Star className="i" aria-hidden />{withLabel && t('fav')}
    </button>
  );
}
