'use client';
import { useTranslations } from 'next-intl';
import { LOCALES, type Locale } from '@/shared/config/i18n';

/** VI * | 한국어 | English with an orange dot on languages still missing (nko-cms-admin §3). */
export function TranslationTabs({ value, onChange, missing, invalid = [] }: { value: Locale; onChange: (l: Locale) => void; missing: Locale[]; invalid?: Locale[] }) {
  const t = useTranslations('admin.common');
  return (
    <div className="ttab" role="tablist">
      {LOCALES.map((l) => (
        <a key={l} role="tab" tabIndex={0} aria-selected={value === l} className={value === l ? 'on' : undefined} onClick={() => onChange(l)} onKeyDown={(e) => e.key === 'Enter' && onChange(l)}>
          {t(`langTab.${l}`)}
          {missing.includes(l) && <span className="dot" title={t('langMissing')} aria-label={t('langMissing')} />}
          {invalid.includes(l) && <span className="dot" style={{ background: 'var(--danger)' }} aria-hidden />}
        </a>
      ))}
    </div>
  );
}
