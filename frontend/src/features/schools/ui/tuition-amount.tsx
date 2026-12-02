'use client';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { LOCALE_INTL, type Locale } from '@/shared/config/i18n';
import { KRW_TO_VND_RATE } from '@/shared/constants/limits';
import { formatKrw, formatVnd, krwToVnd } from '@/shared/lib/format';

/** Every tuition on the site goes through this: ₩ amount, hover / tap shows the VND reference (nko-i18n §5). */
export function TuitionAmount({ krw, suffix, className }: { krw: number | null | undefined; suffix?: string; className?: string }) {
  const t = useTranslations('schoolCard');
  const intl = LOCALE_INTL[useLocale() as Locale];
  const [show, setShow] = useState(false);
  if (krw == null) return <span className="muted">{t('noData')}</span>;
  return (
    <span
      className={['tuition', show ? 'show' : '', className].filter(Boolean).join(' ')}
      tabIndex={0}
      onClick={(e) => { e.stopPropagation(); e.preventDefault(); setShow((v) => !v); }}
      onBlur={() => setShow(false)}
      aria-label={`${formatKrw(krw, intl)}${suffix ?? ''} ≈ ${formatVnd(krwToVnd(krw), intl)} (${t('rateNote')})`}
    >
      {formatKrw(krw, intl)}{suffix}
      <span className="tip" aria-hidden>≈ {formatVnd(krwToVnd(krw), intl)}<small>{t('rateNote')} · 1 ₩ ≈ {KRW_TO_VND_RATE} ₫</small></span>
    </span>
  );
}
