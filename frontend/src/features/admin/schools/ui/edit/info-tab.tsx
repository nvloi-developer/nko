'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { CONTENT_STATUSES, OWNERSHIPS, TOP_TIERS, type ContentStatus, type Ownership, type TopTier } from '@/shared/constants/enums';
import { Field } from '@/shared/ui/field';
import { ImageField } from '@/features/admin/shared/ui/image-field';
import { Toggle } from '@/features/admin/shared/ui/toggle';
import { withAutoSlug, type SchoolForm } from '../../domain/school-form';
import type { Option, SchoolTabProps } from './tab-props';
import { useFieldError } from './use-field-error';

type TextKey = { [K in keyof SchoolForm]: SchoolForm[K] extends string ? K : never }[keyof SchoolForm];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <div className="card" style={{ padding: 18 }}><b style={{ color: 'var(--heading)' }}>{title}</b><div className="mt16">{children}</div></div>;
}

/** Tab "Thông tin chung": identity, classification & numbers, display, logo & cover. */
export function InfoTab({ f, update, readOnly, errors, regions }: SchoolTabProps & { regions: Option[] }) {
  const t = useTranslations('admin.schoolForm');
  const ta = useTranslations('admin');
  const te = useTranslations('enums');
  const err = useFieldError(errors);
  const set = <K extends keyof SchoolForm>(k: K, v: SchoolForm[K]) => update((s) => ({ ...s, [k]: v }));
  const text = (k: TextKey, label: string, o: { type?: 'number' | 'url'; error?: keyof typeof errors; hint?: string; required?: boolean; mono?: boolean } = {}) => (
    <Field label={label} error={o.error ? err(o.error) : undefined} hint={o.hint} required={o.required}>
      <input className="inp" type={o.type === 'number' ? 'number' : o.type === 'url' ? 'url' : 'text'} inputMode={o.type === 'number' ? 'numeric' : undefined} min={o.type === 'number' ? 0 : undefined}
        style={o.mono ? { fontFamily: 'monospace' } : undefined} disabled={readOnly} value={f[k]} onChange={(e) => set(k, e.target.value)} />
    </Field>
  );

  return (
    <div className="grid g2">
      <Section title={t('identity')}>
        <Field label={t('slug')} error={err('slug')} hint={t('slugHint')} required>
          <input className="inp" style={{ fontFamily: 'monospace' }} disabled={readOnly} value={f.slug}
            onChange={(e) => update((s) => ({ ...s, slug: e.target.value.toLowerCase(), slugTouched: true }))}
            onBlur={() => update((s) => (s.slug ? s : withAutoSlug({ ...s, slugTouched: false })))} />
        </Field>
        {text('koreanName', t('koreanName'), { error: 'koreanName', required: true })}
        <div className="f2">
          <Field label={t('region')} error={err('regionId')} required>
            <select className="inp" disabled={readOnly} value={f.regionId} onChange={(e) => set('regionId', e.target.value)}>
              <option value="">{t('regionPh')}</option>
              {regions.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </Field>
          {text('city', t('city'))}
        </div>
        {text('address', t('address'))}
        <div className="f2">
          {text('googleMapsUrl', t('mapsUrl'), { type: 'url', error: 'googleMapsUrl' })}
          {text('websiteUrl', t('websiteUrl'), { type: 'url', error: 'websiteUrl' })}
        </div>
      </Section>

      <Section title={t('classify')}>
        <div className="f2">
          <Field label={t('topTier')}>
            <select className="inp" disabled={readOnly} value={f.topTier} onChange={(e) => set('topTier', e.target.value as TopTier | '')}>
              <option value="">{ta('schools.unranked')}</option>
              {TOP_TIERS.map((x) => <option key={x} value={x}>{te(`topTier.${x}`)}</option>)}
            </select>
          </Field>
          <Field label={t('ownership')}>
            <select className="inp" disabled={readOnly} value={f.ownership} onChange={(e) => set('ownership', e.target.value as Ownership | '')}>
              <option value="">{t('ownershipNone')}</option>
              {OWNERSHIPS.map((x) => <option key={x} value={x}>{te(`ownership.${x}`)}</option>)}
            </select>
          </Field>
        </div>
        <div className="hint" style={{ margin: '-6px 0 10px' }}>{t('topTierHint')}</div>
        <div className="f2">
          {text('foundedYear', t('foundedYear'), { type: 'number', error: 'foundedYear' })}
          {text('applicationFee', t('applicationFee'), { type: 'number' })}
        </div>
        <div className="f2">
          {text('totalStudents', t('totalStudents'), { type: 'number' })}
          {text('internationalStudents', t('internationalStudents'), { type: 'number', error: 'internationalStudents' })}
        </div>
        <div className="row" style={{ margin: '6px 0 12px' }}>
          <Toggle checked={f.hasDormitory} label={t('hasDormitory')} disabled={readOnly} onChange={(v) => set('hasDormitory', v)} />
          <span className="small bold">{t('hasDormitory')}</span>
        </div>
        {f.hasDormitory && (
          <div className="f2">
            {text('dormitoryFeeMin', t('dormFeeMin'), { type: 'number' })}
            {text('dormitoryFeeMax', t('dormFeeMax'), { type: 'number', error: 'dormitoryFeeMax' })}
          </div>
        )}
      </Section>

      <Section title={t('display')}>
        <Field label={t('status')}>
          <select className="inp" disabled={readOnly} value={f.status} onChange={(e) => set('status', e.target.value as ContentStatus)}>
            {CONTENT_STATUSES.map((x) => <option key={x} value={x}>{ta(`contentStatus.${x}`)}</option>)}
          </select>
        </Field>
        <div className="row" style={{ margin: '6px 0 12px' }}>
          <Toggle checked={f.isFeatured} label={t('isFeatured')} disabled={readOnly} onChange={(v) => update((s) => ({ ...s, isFeatured: v, featuredOrder: v ? s.featuredOrder || '1' : '' }))} />
          <span className="small bold">{t('isFeatured')}</span>
        </div>
        {f.isFeatured && text('featuredOrder', t('featuredOrder'), { type: 'number', error: 'featuredOrder', hint: ta('schools.featuredNote') })}
      </Section>

      <Section title={t('images')}>
        <div className="grid g2">
          <ImageField label={t('logo')} value={f.logoUrl} square disabled={readOnly} onChange={(v) => set('logoUrl', v)} />
          <ImageField label={t('cover')} value={f.coverUrl} disabled={readOnly} onChange={(v) => set('coverUrl', v)} />
        </div>
      </Section>
    </div>
  );
}
