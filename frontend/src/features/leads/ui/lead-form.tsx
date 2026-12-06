'use client';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Box, Check, Lock, Newspaper, School } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { useToast } from '@/shared/ui/toast';
import { useErrorMessage } from '@/shared/api/use-error-message';
import { ROUTES } from '@/shared/constants/routes';
import { STUDY_LEVELS, TRACKS, VISA_TYPES, type Track } from '@/shared/constants/enums';
import { initials } from '@/shared/lib/format';
import { useAuth } from '@/features/auth/application/auth-provider';
import { deriveVisaType, leadFormSchema, type LeadContext, type LeadFormValues, type SavedContact } from '../domain/lead';
import { useSubmitLead } from '../application/use-submit-lead';
import { localContactStorage } from '../infrastructure/local-contact.storage';

export interface LeadFormProps extends LeadContext {
  /** Prefix for element ids when several forms are on one page. */
  idPrefix: string;
  onSubmitted?: () => void;
}

const VISA_LABEL = { D4: 'D-4', D2: 'D-2' } as const;

/**
 * ONE lead form for home, service packages, school detail and compare (nko-frontend §7).
 * Remembers the contact after a consented submit; signed-in users get it from their profile.
 */
export function LeadForm({ idPrefix, onSubmitted, ...ctx }: LeadFormProps) {
  const t = useTranslations('leadForm');
  const tEnum = useTranslations('enums');
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const { profile, status } = useAuth();
  const [stored, setStored] = useState<SavedContact | null>(null);
  const [editing, setEditing] = useState(false);
  const [done, setDone] = useState<{ merged: boolean } | null>(null);
  const [visaTouched, setVisaTouched] = useState(false);

  useEffect(() => setStored(localContactStorage.get()), []);

  const fromProfile = status === 'authenticated' && profile?.phone ? { name: profile.fullName, phone: profile.phone } : null;
  const saved = editing ? null : (fromProfile ?? stored);
  const defaultTrack: Track = ctx.servicePackage?.track ?? ctx.track ?? profile?.profileType ?? 'STUDY_FROM_VN';
  const { submit, pending } = useSubmitLead(ctx, { rememberContact: status !== 'authenticated' });

  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: { fullName: '', phone: '', track: defaultTrack, studyLevel: 'LANGUAGE', visaType: 'D4', consent: false },
  });
  const { register, handleSubmit, setValue, watch, formState: { errors }, reset } = form;
  const level = watch('studyLevel');

  useEffect(() => { if (!visaTouched) setValue('visaType', deriveVisaType(level)); }, [level, visaTouched, setValue]);
  useEffect(() => {
    if (saved) { setValue('fullName', saved.name); setValue('phone', saved.phone); }
  }, [saved?.name, saved?.phone]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = handleSubmit(async (v) => {
    try {
      const r = await submit(v);
      setDone(r);
      toast.show(t('okT'), 'success');
      onSubmitted?.();
    } catch (e) {
      toast.show(errorMessage(e), 'error');
    }
  });

  if (done) {
    return (
      <div className="success" role="status">
        <div className="ok"><Check className="i" aria-hidden /></div>
        <b style={{ fontSize: 18, color: 'var(--heading)' }}>{t('okT')}</b>
        <p className="muted small mt8">{done.merged ? t('okMergedD') : t('okD')}</p>
        <Button variant="outline" size="sm" className="mt16" onClick={() => { setDone(null); setStored(localContactStorage.get()); setEditing(false); reset({ ...form.getValues(), consent: false }); }}>{t('again')}</Button>
      </div>
    );
  }

  const err = (k?: string) => (k ? t(k as 'errName') : undefined);
  const id = (s: string) => `${idPrefix}-${s}`;
  const schools = ctx.schools ?? [];

  return (
    <form onSubmit={onSubmit} noValidate>
      {ctx.servicePackage && (
        <div className="field"><label>{t('package')}</label><div className="chip on"><Box className="i" aria-hidden />{tEnum(`track.${ctx.servicePackage.track}`)} · {ctx.servicePackage.name}</div></div>
      )}
      {ctx.post && (
        <div className="leadint"><Newspaper className="i" aria-hidden /><span>{t('fromPost')} <b>{ctx.post.title}</b>{ctx.post.author ? ` · ${t('toAuthor', { name: ctx.post.author })}` : ''}</span></div>
      )}
      {schools.length > 0 && (
        <div className="field"><label>{schools.length > 1 ? t('schools') : t('school')}</label>
          <div className="row wrapf" style={{ gap: 6 }}>{schools.map((s) => <span key={s.id} className="chip on"><School className="i" aria-hidden />{s.name}</span>)}</div>
        </div>
      )}
      {saved ? (
        <div className="field">
          <label>{fromProfile && !editing ? t('fromProfile') : t('savedAs')}</label>
          <div className="saved-contact">
            <div className="avatar">{initials(saved.name).slice(-1)}</div>
            <div style={{ flex: 1, minWidth: 0 }}><b>{saved.name}</b><div className="xs muted">{saved.phone}</div></div>
            {!fromProfile && <button type="button" className="small bold" style={{ color: 'var(--brand-ink)', background: 'none', border: 0 }} onClick={() => setEditing(true)}>{t('edit')}</button>}
          </div>
          {!fromProfile && (
            <button type="button" className="xs muted" style={{ display: 'inline-block', marginTop: 6, textDecoration: 'underline', background: 'none', border: 0 }}
              onClick={() => { localContactStorage.forget(); setStored(null); setEditing(true); setValue('fullName', ''); setValue('phone', ''); }}>{t('notYou')}</button>
          )}
        </div>
      ) : (
        <>
          <Field label={t('name')} required error={err(errors.fullName?.message)}>
            <input id={id('name')} className="inp" autoComplete="name" placeholder={t('namePh')} {...register('fullName')} />
          </Field>
          <Field label={t('phone')} required error={err(errors.phone?.message)}>
            <input id={id('phone')} className="inp" inputMode="tel" autoComplete="tel" placeholder={t('phonePh')} {...register('phone')} />
          </Field>
        </>
      )}
      {!ctx.servicePackage && (
        <Field label={t('track')} required>
          <select id={id('track')} className="inp" {...register('track')}>
            {TRACKS.map((x) => <option key={x} value={x}>{tEnum(`track.${x}`)}</option>)}
          </select>
        </Field>
      )}
      <div className="f2">
        <Field label={t('level')} required>
          <select id={id('level')} className="inp" {...register('studyLevel')}>
            {STUDY_LEVELS.map((x) => <option key={x} value={x}>{tEnum(`studyLevel.${x}`)}</option>)}
          </select>
        </Field>
        <Field label={t('visa')} labelExtra={visaTouched ? null : <span className="visa-auto">{t('visaAuto')}</span>}>
          <select id={id('visa')} className="inp" {...register('visaType', { onChange: () => setVisaTouched(true) })}>
            {VISA_TYPES.map((x) => <option key={x} value={x}>{VISA_LABEL[x]}</option>)}
          </select>
        </Field>
      </div>
      <div className="hint" style={{ margin: '-6px 0 10px' }}>{t('visaHint')}</div>
      <label className="check" htmlFor={id('consent')}>
        <input id={id('consent')} type="checkbox" {...register('consent')} aria-invalid={errors.consent ? true : undefined} />
        <span>{t.rich('consent', { link: (c) => <Link href={ROUTES.privacy} target="_blank" style={{ textDecoration: 'underline' }}>{c}</Link> })}</span>
      </label>
      {errors.consent && <div className="err" role="alert">{err(errors.consent.message)}</div>}
      <Button type="submit" block className="mt16" loading={pending}>{saved ? t('submitQuick') : t('submit')}</Button>
      <p className="xs muted center mt8 row" style={{ justifyContent: 'center', gap: 4 }}><Lock className="i" style={{ width: 13, height: 13 }} aria-hidden /> {t('secure')}</p>
    </form>
  );
}
