import { ApiError } from './api-error';

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
}
export interface Paged<T> {
  items: T[];
  meta: PageMeta;
}

export type QueryValue = string | number | boolean | null | undefined | readonly (string | number)[];

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  query?: Record<string, QueryValue>;
  body?: unknown;
  locale?: string;
  token?: string | null;
  signal?: AbortSignal;
  /** Next.js data cache (server only): tags + revalidate seconds, or no-store. */
  next?: { tags?: string[]; revalidate?: number | false };
  cache?: RequestCache;
}

/** Arrays are sent comma-separated (backend ToArray accepts both forms). Empty values are dropped. */
export function buildQuery(query?: Record<string, QueryValue>): string {
  if (!query) return '';
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v)) {
      if (v.length) p.set(k, v.join(','));
    } else p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

async function parseError(res: Response): Promise<ApiError> {
  try {
    const json = (await res.json()) as { error?: { code?: string; details?: unknown } };
    return new ApiError(json.error?.code ?? 'INTERNAL_ERROR', res.status, json.error?.details);
  } catch {
    return new ApiError('INTERNAL_ERROR', res.status);
  }
}

/** One typed fetch for server and browser. Returns the raw envelope `{ data, meta? }`. */
export async function request<T>(baseUrl: string, path: string, o: RequestOptions = {}): Promise<{ data: T; meta?: PageMeta }> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (o.body !== undefined) headers['Content-Type'] = 'application/json';
  if (o.locale) headers['x-locale'] = o.locale;
  if (o.token) headers.Authorization = `Bearer ${o.token}`;
  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}${buildQuery(o.query)}`, {
      method: o.method ?? 'GET',
      headers,
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
      signal: o.signal,
      cache: o.cache,
      credentials: 'same-origin',
      ...(o.next ? { next: o.next } : {}),
    } as RequestInit);
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw ApiError.network();
  }
  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return { data: undefined as T };
  return (await res.json()) as { data: T; meta?: PageMeta };
}

/** Binary download (Excel export). */
export async function requestBlob(baseUrl: string, path: string, o: RequestOptions = {}): Promise<{ blob: Blob; fileName: string | null }> {
  const headers: Record<string, string> = {};
  if (o.token) headers.Authorization = `Bearer ${o.token}`;
  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}${buildQuery(o.query)}`, { headers, credentials: 'same-origin' });
  } catch {
    throw ApiError.network();
  }
  if (!res.ok) throw await parseError(res);
  const cd = res.headers.get('content-disposition') ?? '';
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
  return { blob: await res.blob(), fileName: m ? decodeURIComponent(m[1]) : null };
}
