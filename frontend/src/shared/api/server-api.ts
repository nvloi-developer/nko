import 'server-only';
import { getLocale } from 'next-intl/server';
import { serverEnv } from '@/shared/config/server-env';
import { getServerAccessToken } from '@/features/auth/infrastructure/supabase-server';
import { request, type RequestOptions } from './http';

const BASE = `${serverEnv.API_INTERNAL_URL}/api/v1`;

/** Server Components → NestJS over the internal URL. Public reads are cached with tags (revalidated by the backend). */
export async function serverApi<T>(path: string, o: RequestOptions & { auth?: boolean } = {}) {
  const locale = o.locale ?? (await getLocale());
  const token = o.auth ? await getServerAccessToken() : undefined;
  return request<T>(BASE, path, { ...o, locale, token, cache: o.auth ? 'no-store' : o.cache });
}
