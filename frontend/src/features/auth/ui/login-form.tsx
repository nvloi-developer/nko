'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { loginSchema, type LoginInput } from '../domain/credentials';
import { useAuthActions, type AuthMessageKey } from '../application/use-auth-actions';
import { useAuthRedirect } from '../application/use-auth-redirect';
import { AuthAlert } from './auth-alert';
import { GoogleButton } from './google-button';

const CALLBACK_ERRORS: Record<string, AuthMessageKey> = { callback: 'auth.callbackFailed', locked: 'auth.locked' };

export function LoginForm() {
  const t = useTranslations('auth');
  const { login } = useAuthActions();
  const { next, done, initialError } = useAuthRedirect();
  const [alert, setAlert] = useState<AuthMessageKey | null>(initialError ? CALLBACK_ERRORS[initialError] ?? null : null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });
  const err = (m?: string) => (m ? t(m as 'emailInvalid') : undefined);

  const onSubmit = handleSubmit(async (v) => {
    setAlert(null);
    const r = await login(v);
    if (r.ok) done(r.profile);
    else setAlert(r.message);
  });

  return (
    <>
      <h1>{t('loginT')}</h1>
      <p className="muted">{t('loginD')}</p>
      <GoogleButton next={next} onError={() => setAlert('auth.googleFailed')} />
      <div className="or">{t('or')}</div>
      <AuthAlert message={alert} />
      <form onSubmit={onSubmit} noValidate>
        <Field label={t('email')} error={err(errors.email?.message)}><input className="inp" type="email" autoComplete="email" {...register('email')} /></Field>
        <Field label={t('pw')} error={err(errors.password?.message)}><input className="inp" type="password" autoComplete="current-password" {...register('password')} /></Field>
        <Button type="submit" block loading={isSubmitting}>{t('login')}</Button>
      </form>
      <p className="center small mt16">{t('noAcc')} <Link className="bold" style={{ color: 'var(--brand-ink)' }} href={next ? `${ROUTES.register}?next=${encodeURIComponent(next)}` : ROUTES.register}>{t('reg')}</Link></p>
    </>
  );
}
