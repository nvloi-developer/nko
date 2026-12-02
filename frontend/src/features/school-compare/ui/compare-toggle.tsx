'use client';
import { Check, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { useCompare } from '../application/compare-provider';
import type { CompareItem } from '../domain/compare-list';

/** Pill "+ So sánh" / "✓ Đã chọn so sánh" (not a tiny checkbox) — aria-pressed, pop animation via CSS. */
export function CompareToggle({ school, onDark, className }: { school: CompareItem; onDark?: boolean; className?: string }) {
  const t = useTranslations('schoolCard');
  const { has, toggle } = useCompare();
  const on = has(school.id);
  return (
    <button
      type="button"
      className={cn('cmp-btn', on && 'on', onDark && 'on-dark', className)}
      aria-pressed={on}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(school); }}
    >
      {on ? <Check className="i" aria-hidden /> : <Plus className="i" aria-hidden />}
      {on ? t('cmpOn') : t('compare')}
    </button>
  );
}
