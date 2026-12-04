import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { publicEnv } from '@/shared/config/env';
import { AUTH_COOKIE_NAME, type AuthRealm } from '../domain/auth-realm';

/** Server Components / Route Handlers: read the realm's session from cookies (writes are ignored outside actions/handlers). */
export async function getSupabaseServer(realm: AuthRealm = 'site') {
  const store = await cookies();
  return createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: { name: AUTH_COOKIE_NAME[realm] },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component — middleware already refreshed the session.
        }
      },
    },
  });
}

/** Access token of the realm's session for calling the NestJS API from the server (null for guests). */
export async function getServerAccessToken(realm: AuthRealm = 'site'): Promise<string | null> {
  const supabase = await getSupabaseServer(realm);
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
