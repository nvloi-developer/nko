'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { ErrorState } from '@/shared/ui/states';
import { BAND_STAT_KEYS, HERO_STAT_KEYS, SITE_STAT_MAX } from '@/features/site-settings/domain/site-settings';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { countChanges, toForm, toPayload, validateSiteSettings, type SiteSettingsErrors, type SiteSettingsForm, type SiteSettingsTextKey } from '../domain/site-settings-form';
import { siteSettingsKey, siteSettingsRepository } from '../infrastructure/site-settings.repository';
import { SiteSettingsPreview } from './site-settings-preview';

/** /admin/site-settings — contacts, social links, homepage numbers; live preview; one copy for all languages (mockup Cấu hình website). */
export function SiteSettingsView() {
  const t = useTranslations('admin');
  const q = useQuery({ queryKey: siteSettingsKey, queryFn: siteSettingsRepository.get });
  const header = <PageHeader title={t('siteSettings.title')} crumb={t('siteSettings.crumb')} />;
  if (q.isPending) return <>{header}<div className="card" style={{ minHeight: 420 }} aria-busy /></>;
  if (q.isError) return <>{header}<ErrorState title={t('common.loadErrorT')} action={<Button size="sm" onClick={() => void q.refetch()}>{t('common.retry')}</Button>} /></>;
  return <SiteSettingsEditor key={q.data.updatedAt} saved={toForm(q.data)} header={header} />;
}

function SiteSettingsEditor({ saved, header }: { saved: SiteSettingsForm; header: React.ReactNode }) {
  const t = useTranslations('admin.siteSettings');
  const tc = useTranslations('admin.common');
  const th = useTranslations('home');
  const { can } = useAdminSession();
  const readOnly = !can('setting:update');
  const [f, setF] = useState(saved);
  const [errors, setErrors] = useState<SiteSettingsErrors>({});
  const changes = countChanges(f, saved);

  useEffect(() => {
    if (!changes) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changes]);

  const save = useAdminMutation((form: SiteSettingsForm) => siteSettingsRepository.save(toPayload(form)), { success: t('saved'), invalidate: [siteSettingsKey] });

  const update = (next: SiteSettingsForm) => {
    setF(next);
    if (Object.keys(errors).length) setErrors(validateSiteSettings(next));
  };
  const submit = () => {
    const e = validateSiteSettings(f);
    setErrors(e);
    if (!Object.keys(e).length) save.mutate(f);
  };
  const err = (k: string) => (errors[k] ? t(errors[k]) : undefined);
  const text = (k: SiteSettingsTextKey, label: string, o: { hint?: string; type?: string; maxLength?: number; placeholder?: string } = {}) => (
    <Field label={label} error={err(k)} hint={!err(k) ? o.hint : undefined}>
      <input className="inp" type={o.type ?? 'text'} maxLength={o.maxLength} placeholder={o.placeholder} value={f[k]} onChange={(e) => update({ ...f, [k]: e.target.value })} />
    </Field>
  );
  const stat = (row: 'heroStats' | 'bandStats', i: number, label: string) => {
    const e = err(`${row}.${i}`);
    return (
      <label className="ss-stat" key={`${row}${i}`}>
        <span className="lab">{label}</span>
        <span>
          <input className={`inp${e ? ' input-err' : ''}`} maxLength={SITE_STAT_MAX} aria-invalid={e ? true : undefined} value={f[row][i]} onChange={(ev) => update({ ...f, [row]: f[row].map((v, j) => (j === i ? ev.target.value : v)) })} />
          {e && <span className="err" role="alert">{e}</span>}
        </span>
      </label>
    );
  };

  return (
    <>
      {header}
      <p className="small muted" style={{ marginTop: -6, marginBottom: 16, maxWidth: '80ch' }}>{t('note')}</p>
      <div className="ss-grid">
        <fieldset disabled={readOnly} className="ss-form">
          <section className="card">
            <h3>{t('contactT')}</h3><p className="xs muted">{t('contactD')}</p>
            <div className="f2">{text('hotline', t('hotline'), { hint: t('hotlineHint'), maxLength: 20 })}{text('email', t('email'), { type: 'email', maxLength: 120 })}</div>
            <div className="f2">{text('hours', t('hours'), { maxLength: 40 })}{text('license', t('license'), { maxLength: 120 })}</div>
            {text('address', t('address'), { maxLength: 200 })}
          </section>
          <section className="card">
            <h3>{t('socialT')}</h3><p className="xs muted">{t('socialD')}</p>
            <div className="f2">
              {text('zalo', 'Zalo', { type: 'url', maxLength: 300, placeholder: 'https://zalo.me/…', hint: f.zalo.trim() ? undefined : t('socialEmpty') })}
              {text('messenger', 'Messenger', { type: 'url', maxLength: 300, placeholder: 'https://m.me/…', hint: f.messenger.trim() ? undefined : t('socialEmpty') })}
            </div>
            <div className="f2">
              {text('facebook', 'Facebook', { type: 'url', maxLength: 300, placeholder: 'https://www.facebook.com/…', hint: f.facebook.trim() ? undefined : t('socialEmpty') })}
              {text('kakao', 'KakaoTalk', { type: 'url', maxLength: 300, placeholder: 'https://…', hint: f.kakao.trim() ? undefined : t('socialEmpty') })}
            </div>
          </section>
          <section className="card">
            <h3>{t('statsT')}</h3><p className="xs muted">{t('statsD')}</p>
            <b className="ss-sub">{t('heroT')}</b>
            {HERO_STAT_KEYS.map((k, i) => stat('heroStats', i, th(`stats.${k}`)))}
            <b className="ss-sub">{t('bandT')}</b>
            {BAND_STAT_KEYS.map((k, i) => stat('bandStats', i, th(`band.${k}`)))}
          </section>
        </fieldset>
        <SiteSettingsPreview f={f} />
      </div>
      {!readOnly && (
        <div className="ss-bar">
          <span className="small muted" aria-live="polite">{changes ? t('dirty', { n: changes }) : t('noChanges')}</span>
          <span className="row" style={{ gap: 8 }}>
            <Button variant="outline" size="sm" disabled={!changes || save.isPending} onClick={() => { setF(saved); setErrors({}); }}>{t('undo')}</Button>
            <Button size="sm" disabled={!changes} loading={save.isPending} onClick={submit}>{tc('save')}</Button>
          </span>
        </div>
      )}
    </>
  );
}
