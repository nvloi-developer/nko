'use client';
import { useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { useToast } from '@/shared/ui/toast';
import type { Profile } from '@/features/account/domain/profile.types';
import { safeNextPath } from '../domain/next-path';

/** Where to go after a successful sign-in: onboarding first if the profile type is missing, else `?next=` or home. */
export function useAuthRedirect() {
  const params = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const t = useTranslations('auth');
  const next = safeNextPath(params.get('next'));
  const done = useCallback((p: Profile) => {
    if (!p.profileType) {
      router.replace(next ? `${ROUTES.onboarding}?next=${encodeURIComponent(next)}` : ROUTES.onboarding);
      return;
    }
    toast.show(t('welcome', { name: p.fullName || p.email }), 'success');
    router.replace(next ?? ROUTES.home);
  }, [next, router, toast, t]);
  return { next, done, initialError: params.get('error') };
}
