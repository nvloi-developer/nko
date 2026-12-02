'use client';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { registerSchema, type RegisterInput } from '../domain/credentials';
import { useAuthActions, type AuthMessageKey } from '../application/use-auth-actions';
import { useAuthRedirect } from '../application/use-auth-redirect';
import { AuthAlert } from './auth-alert';
import { GoogleButton } from './google-button';
import { ProfileTypePicker } from './profile-type-picker';

export function RegisterForm() {
  const t = useTranslations();
  const { register: signUp } = useAuthActions();
  const { next, done } = useAuthRedirect();
  const [alert, setAlert] = useState<{ message: AuthMessageKey; tone: 'danger' | 'info' } | null>(null);
  const { register, control, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', profileType: undefined, consent: false as unknown as true },
  });
  const err = (m?: string) => (m ? t(`auth.${m}` as 'auth.emailInvalid') : undefined);

  const onSubmit = handleSubmit(async (v) => {
    setAlert(null);
    const r = await signUp(v);
    if (r.ok) done(r.profile);
    else setAlert({ message: r.message, tone: r.tone });
  });

  return (
    <>
      <h1>{t('auth.regT')}</h1>
      <p className="muted">{t('auth.regD')}</p>
      <GoogleButton next={next} onError={() => setAlert({ message: 'auth.googleFailed', tone: 'danger' })} />
      <div className="or">{t('auth.or')}</div>
      <AuthAlert message={alert?.message ?? null} tone={alert?.tone} />
      <form onSubmit={onSubmit} noValidate>
        <Field label={t('leadForm.name')} error={err(errors.fullName?.message)}><input className="inp" autoComplete="name" placeholder={t('leadForm.namePh')} {...register('fullName')} /></Field>
        <Field label={t('auth.email')} error={err(errors.email?.message)}><input className="inp" type="email" autoComplete="email" placeholder="ban@email.com" {...register('email')} /></Field>
        <Field label={t('auth.pw')} hint={t('auth.pwHint')} error={err(errors.password?.message)}><input className="inp" type="password" autoComplete="new-password" {...register('password')} /></Field>
        <div className="field">
          <span className="field-label" id="reg-ptype">{t('auth.ptype')} *</span>
          <Controller control={control} name="profileType" render={({ field }) => (
            <ProfileTypePicker value={field.value} onChange={field.onChange} name="profileType" labelledBy="reg-ptype" invalid={!!errors.profileType} describedBy={errors.profileType ? 'reg-ptype-err' : undefined} />
          )} />
          {errors.profileType && <div className="err" id="reg-ptype-err" role="alert">{err(errors.profileType.message)}</div>}
        </div>
        <label className="check">
          <input type="checkbox" {...register('consent')} aria-invalid={errors.consent ? true : undefined} />
          <span>{t.rich('auth.consent', { link: (c) => <Link href={ROUTES.privacy} target="_blank" style={{ textDecoration: 'underline' }}>{c}</Link> })}</span>
        </label>
        {errors.consent && <div className="err" role="alert">{err(errors.consent.message)}</div>}
        <Button type="submit" block className="mt16" loading={isSubmitting}>{t('auth.regBtn')}</Button>
      </form>
      <p className="center small mt16">{t('auth.hasAcc')} <Link className="bold" style={{ color: 'var(--brand-ink)' }} href={next ? `${ROUTES.login}?next=${encodeURIComponent(next)}` : ROUTES.login}>{t('auth.login')}</Link></p>
    </>
  );
}
