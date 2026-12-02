'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations } from 'next-intl';
import { Info } from 'lucide-react';
import { isApiError } from '@/shared/api/api-error';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { supabaseAuthGateway } from '@/features/auth/infrastructure/supabase-auth.gateway';
import { adminAuthRepository } from '../infrastructure/admin-auth.repository';
import { firstAllowedHref } from '../domain/admin-nav';

const schema = z.object({ email: z.string().trim().email('emailInvalid'), password: z.string().min(1, 'pwRequired') });
type Values = z.infer<typeof schema>;
type Alert = 'badCred' | 'notAdmin' | 'locked' | 'expired';
const REASONS: Alert[] = ['notAdmin', 'locked', 'expired'];

/** /admin/login — email + password only (no sign-up, no Google). Role/lock checked by GET /admin/auth/me?event=login. */
export function AdminLoginForm() {
  const t = useTranslations('admin.login');
  const tErr = useTranslations('errors');
  const router = useRouter();
  const reason = useSearchParams().get('reason') as Alert | null;
  const [alert, setAlert] = useState<Alert | 'network' | null>(reason && REASONS.includes(reason) ? reason : null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async (v) => {
    setAlert(null);
    const { error } = await supabaseAuthGateway.signInWithPassword(v.email, v.password);
    if (error) { setAlert(error === 'NETWORK' ? 'network' : 'badCred'); return; }
    try {
      const me = await adminAuthRepository.me('login');
      router.replace(firstAllowedHref(me) ?? ADMIN_ROUTES.dashboard);
    } catch (e) {
      await supabaseAuthGateway.signOut();
      setAlert(isApiError(e) && e.code === 'ACCOUNT_LOCKED' ? 'locked' : isApiError(e) && e.code === 'NETWORK' ? 'network' : 'notAdmin');
    }
  });

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: 20 }}>
      <div className="card" style={{ width: '100%', maxWidth: 400, padding: 32 }}>
        <div className="logo"><BrandLogo /></div>
        <h1 className="mt24" style={{ fontSize: 26, color: 'var(--heading)' }}>{t('title')}</h1>
        <p className="small muted">{t('desc')}</p>
        {alert && <div className="auth-alert danger mt16" role="alert"><Info className="i" aria-hidden /> <span>{alert === 'network' ? tErr('NETWORK') : t(alert)}</span></div>}
        <form className="mt16" onSubmit={onSubmit} noValidate>
          <Field label={t('email')} error={errors.email && t(errors.email.message as 'emailInvalid')}><input className="inp" type="email" autoComplete="username" {...register('email')} /></Field>
          <Field label={t('password')} error={errors.password && t(errors.password.message as 'pwRequired')}><input className="inp" type="password" autoComplete="current-password" {...register('password')} /></Field>
          <Button type="submit" variant="dark" block loading={isSubmitting}>{t('submit')}</Button>
          <p className="xs muted center mt16">{t('forgot')}</p>
        </form>
      </div>
    </div>
  );
}
