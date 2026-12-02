import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { publicEnv } from '@/shared/config/env';

type CookieToSet = { name: string; value: string; options?: Parameters<NextResponse['cookies']['set']>[2] };

const hasSupabaseCookie = (req: NextRequest) => req.cookies.getAll().some((c) => c.name.startsWith('sb-'));

/**
 * Refreshes an expiring Supabase session before the page renders.
 * Updated cookies are written to the request (so this render sees them) and returned for the response.
 */
export async function refreshSupabaseSession(req: NextRequest): Promise<CookieToSet[]> {
  if (!hasSupabaseCookie(req)) return [];
  const pending: CookieToSet[] = [];
  const supabase = createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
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
