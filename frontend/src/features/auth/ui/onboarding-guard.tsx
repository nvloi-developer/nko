'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { useAuth } from '../application/auth-provider';

// Register picks the type itself (signUp → onboarding call); don't race it.
const EXEMPT: string[] = [ROUTES.onboarding, ROUTES.register, ROUTES.login];

/** A signed-in student without a profile type must pick one first (nko-auth §5, step 2). */
export function OnboardingGuard() {
  const { status, profile } = useAuth();
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (status === 'authenticated' && profile && !profile.profileType && !EXEMPT.includes(path)) router.replace(ROUTES.onboarding);
  }, [status, profile, path, router]);
  return null;
}
