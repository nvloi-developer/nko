import { NextResponse, type NextRequest } from 'next/server';
import { getPathname } from '@/i18n/navigation';
import { toLocale } from '@/shared/config/i18n';
import { publicEnv } from '@/shared/config/env';
import { serverEnv } from '@/shared/config/server-env';
import { ROUTES } from '@/shared/constants/routes';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { request } from '@/shared/api/http';
import { isApiError } from '@/shared/api/api-error';
import type { Profile } from '@/features/account/domain/profile.types';
import { getSupabaseServer } from '@/features/auth/infrastructure/supabase-server';
import { safeNextPath } from '@/features/auth/domain/next-path';

/**
 * Google OAuth return (nko-auth §5.2): exchange the code for a session cookie, then
 * no profile type → onboarding; locked → back to login with a message; otherwise `next` or home.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const locale = toLocale(url.searchParams.get('locale') ?? undefined);
  const next = safeNextPath(url.searchParams.get('next'));
  const go = (href: string) => NextResponse.redirect(new URL(getPathname({ href, locale }), publicEnv.NEXT_PUBLIC_SITE_URL));

  const code = url.searchParams.get('code');
  if (!code) return go(`${ROUTES.login}?error=callback`);

  const supabase = await getSupabaseServer();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.session) return go(`${ROUTES.login}?error=callback`);

  try {
    const me = await request<Profile>(`${serverEnv.API_INTERNAL_URL}/api/v1`, API_ROUTES.public.me, { token: data.session.access_token, locale, cache: 'no-store' });
    if (!me.data.profileType) return go(next ? `${ROUTES.onboarding}?next=${encodeURIComponent(next)}` : ROUTES.onboarding);
  } catch (e) {
    if (isApiError(e) && e.code === 'ACCOUNT_LOCKED') {
      await supabase.auth.signOut();
      return go(`${ROUTES.login}?error=locked`);
    }
    // API unreachable: keep the session; the site retries GET /public/me and the onboarding guard still applies.
  }
  return go(next ?? ROUTES.home);
}

export const dynamic = 'force-dynamic';
