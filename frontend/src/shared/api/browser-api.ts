'use client';
import { getSupabaseBrowser } from '@/features/auth/infrastructure/supabase-browser';
import { request, requestBlob, type RequestOptions } from './http';

const BASE = '/api/v1';

async function currentToken(): Promise<string | null> {
  const { data } = await (await getSupabaseBrowser()).auth.getSession();
  return data.session?.access_token ?? null;
}

/** Browser → same-origin /api/v1 (Next rewrite → NestJS). Attaches the Supabase access token when signed in. */
export async function browserApi<T>(path: string, o: RequestOptions = {}) {
  const token = o.token === undefined ? await currentToken() : o.token;
  return request<T>(BASE, path, { ...o, token });
}

export async function browserDownload(path: string, query?: RequestOptions['query']) {
  return requestBlob(BASE, path, { query, token: await currentToken() });
}
