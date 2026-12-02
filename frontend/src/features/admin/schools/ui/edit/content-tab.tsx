'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@/shared/config/i18n';
import { Field } from '@/shared/ui/field';
import { TranslationTabs } from '@/features/admin/shared/ui/translation-tabs';
import { missingSchoolLocales, type SchoolText } from '../../domain/school-form';
import type { SchoolTabProps } from './tab-props';
import { useFieldError } from './use-field-error';

/** Tab "Nội dung & bản dịch": VI required, KO/EN fall back to VI on the website. */
export function ContentTab({ f, update, readOnly, errors }: SchoolTabProps) {
  const t = useTranslations('admin');
  const err = useFieldError(errors);
  const [lang, setLang] = useState<Locale>('vi');
  const v = f.text[lang];
  const set = (k: keyof SchoolText, value: string) => update((s) => ({ ...s, text: { ...s.text, [lang]: { ...s.text[lang], [k]: value } } }));
  const ph = (k: keyof SchoolText) => (lang === 'vi' ? undefined : f.text.vi[k] || undefined);
  const input = (k: keyof SchoolText, label: string, error?: string) => (
    <Field label={label} error={error} required={k === 'name' && lang === 'vi'}>
      <input className="inp" lang={lang} disabled={readOnly} placeholder={ph(k)} value={v[k]} onChange={(e) => set(k, e.target.value)} />
    </Field>
  );
  const area = (k: keyof SchoolText, label: string, rows: number) => (
    <Field label={label}><textarea className="inp" lang={lang} rows={rows} disabled={readOnly} placeholder={ph(k)} value={v[k]} onChange={(e) => set(k, e.target.value)} /></Field>
  );

  return (
    <div className="card" style={{ padding: 18 }}>
      <TranslationTabs value={lang} onChange={setLang} missing={missingSchoolLocales(f)} invalid={errors.name ? ['vi'] : []} />
      <p className="xs muted">{t('common.langHint')}</p>
      <div className="grid g2 mt16">
        <div>
          {input('name', t('schoolForm.name'), lang === 'vi' ? err('name') : undefined)}
          {input('shortDescription', t('schoolForm.shortDescription'))}
          {area('overview', t('schoolForm.overview'), 6)}
          {area('highlights', t('schoolForm.highlights'), 3)}
        </div>
        <div>
          {area('admissionRequirements', t('schoolForm.admission'), 5)}
          {area('dormitoryInfo', t('schoolForm.dormitoryInfo'), 4)}
          {input('seoTitle', t('schoolForm.seoTitle'))}
          {area('seoDescription', t('schoolForm.seoDescription'), 2)}
        </div>
      </div>
    </div>
  );
}
