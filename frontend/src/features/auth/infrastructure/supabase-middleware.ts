import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { publicEnv } from '@/shared/config/env';
import { AUTH_COOKIE_NAME, isRealmCookie, type AuthRealm } from '../domain/auth-realm';

type CookieToSet = { name: string; value: string; options?: Parameters<NextResponse['cookies']['set']>[2] };

const hasRealmCookie = (req: NextRequest, realm: AuthRealm) => req.cookies.getAll().some((c) => isRealmCookie(c.name, realm));

/**
 * Refreshes the expiring Supabase session of one realm (website or CMS) before the page renders.
 * Updated cookies are written to the request (so this render sees them) and returned for the response.
 */
export async function refreshSupabaseSession(req: NextRequest, realm: AuthRealm): Promise<CookieToSet[]> {
  if (!hasRealmCookie(req, realm)) return [];
  const pending: CookieToSet[] = [];
  const supabase = createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: { name: AUTH_COOKIE_NAME[realm] },
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value, options }) => {
          req.cookies.set(name, value);
          pending.push({ name, value, options });
        });
      },
    },
  });
  try {
    await supabase.auth.getUser();
  } catch {
    // Network issue with Supabase: keep the current cookies, the page treats the user as before.
  }
  return pending;
}

export function applyCookies(res: NextResponse, list: CookieToSet[]): void {
  list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
}
