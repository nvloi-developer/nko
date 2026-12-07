'use client';
import { getSupabaseBrowser } from '@/features/auth/infrastructure/supabase-browser';
import { browserApi } from './browser-api';

export const STORAGE_BUCKET_DOSSIER_FILES = 'dossier-files';
export type PrivateUploadError = 'tooBig' | 'badType' | 'uploadFailed';

interface Limits { maxBytes: number; types: readonly string[] }

/**
 * Student documents / form files: NestJS signs an upload slot in the private bucket, the browser sends the
 * file straight to Supabase Storage, then NestJS confirms (checks the path and that the object exists).
 * `nameOnly`: the confirm endpoint takes just { path, fileName } (blank form of a document type).
 */
export async function uploadPrivateFile(
  file: File,
  limits: Limits,
  routes: { sign: string; confirm: string; confirmMethod?: 'POST' | 'PUT'; nameOnly?: boolean },
): Promise<{ ok: true } | { error: PrivateUploadError }> {
  if (!limits.types.includes(file.type)) return { error: 'badType' };
  if (file.size > limits.maxBytes) return { error: 'tooBig' };
  const meta = { fileName: file.name, contentType: file.type, size: file.size };
  try {
    const { data } = await browserApi<{ path: string; token: string }>(routes.sign, { method: 'POST', body: meta });
    const { error } = await (await getSupabaseBrowser()).storage.from(STORAGE_BUCKET_DOSSIER_FILES).uploadToSignedUrl(data.path, data.token, file, { contentType: file.type });
    if (error) return { error: 'uploadFailed' };
    await browserApi(routes.confirm, { method: routes.confirmMethod ?? 'POST', body: routes.nameOnly ? { path: data.path, fileName: file.name } : { ...meta, path: data.path } });
    return { ok: true };
  } catch {
    return { error: 'uploadFailed' };
  }
}

/** Opens a short-lived signed link (60 s) in a new tab. The tab is opened first so pop-up blockers allow it. */
export async function openSignedLink(route: string): Promise<boolean> {
  const tab = window.open('about:blank', '_blank');
  try {
    const { data } = await browserApi<{ url: string }>(route);
    if (tab) tab.location.href = data.url;
    else window.location.href = data.url;
    return true;
  } catch {
    tab?.close();
    return false;
  }
}
