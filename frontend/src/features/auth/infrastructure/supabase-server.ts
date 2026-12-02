import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { publicEnv } from '@/shared/config/env';

/** Server Components / Route Handlers: read the session from cookies (writes are ignored outside actions/handlers). */
export async function getSupabaseServer() {
  const store = await cookies();
  return createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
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

/** Access token for calling the NestJS API from the server (null for guests). */
export async function getServerAccessToken(): Promise<string | null> {
  const supabase = await getSupabaseServer();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
