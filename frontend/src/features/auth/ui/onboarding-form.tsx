'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Mail } from 'lucide-react';
import { useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import type { Track } from '@/shared/constants/enums';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/states';
import { loginHref } from '../domain/next-path';
import { useAuth } from '../application/auth-provider';
import { useAuthActions, type AuthMessageKey } from '../application/use-auth-actions';
import { useAuthRedirect } from '../application/use-auth-redirect';
import { AuthAlert } from './auth-alert';
import { ProfileTypePicker } from './profile-type-picker';

/** Step 2 after Google sign-in: pick the profile type (required before any signed-in page). */
export function OnboardingForm() {
  const t = useTranslations('auth');
  const { status, profile } = useAuth();
  const { completeOnboarding } = useAuthActions();
  const { done } = useAuthRedirect();
  const router = useRouter();
  const [value, setValue] = useState<Track | null>(null);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<AuthMessageKey | null>(null);

  useEffect(() => {
    if (status === 'guest' || status === 'locked') router.replace(loginHref(ROUTES.login, ROUTES.onboarding));
    else if (status === 'authenticated' && profile?.profileType) done(profile);
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    if (!value) return;
    setBusy(true);
    setAlert(null);
    const r = await completeOnboarding(value);
    if (r.ok) done(r.profile);
    else { setAlert(r.message); setBusy(false); }
  };

  return (
    <div className="wrap" style={{ padding: '60px 22px', maxWidth: 640 }}>
      <div className="card" style={{ padding: 32 }}>
        <div className="row"><Mail className="i" aria-hidden />{profile ? <span className="small muted">{profile.email}</span> : <Skeleton style={{ width: 180, height: 14 }} />}</div>
        <h1 className="mt16" style={{ fontSize: 26, color: 'var(--heading)' }}>{t('obT')}</h1>
        <p className="muted">{t('obD')}</p>
        <div className="mt24"><ProfileTypePicker value={value} onChange={setValue} name="ob" /></div>
        <div className="mt16"><AuthAlert message={alert} /></div>
        <Button block className="mt8" disabled={!value || status !== 'authenticated'} loading={busy} onClick={submit}>{t('continue')}</Button>
      </div>
    </div>
  );
}
