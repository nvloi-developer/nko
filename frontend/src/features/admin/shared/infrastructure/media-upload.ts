'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { STORAGE_BUCKET_PUBLIC_MEDIA, UPLOAD_ALLOWED_TYPES, UPLOAD_MAX_BYTES } from '@/shared/constants/limits';
import { getSupabaseBrowser } from '@/features/auth/infrastructure/supabase-browser';

export type UploadError = 'tooBig' | 'badType' | 'uploadFailed';
const MAX_SIDE = 1920;

/** Downscale raster images to ≤ 1920px (WebP) before upload; SVG passes through. */
async function shrink(file: File): Promise<File> {
  if (file.type === 'image/svg+xml') return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.type === 'image/webp') return file;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.85));
  return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' }) : file;
}

/** Signed URL from NestJS → direct upload to Supabase Storage (public-media) → public URL to store on the record. */
export async function uploadImage(original: File): Promise<{ url: string } | { error: UploadError }> {
  if (!(UPLOAD_ALLOWED_TYPES as readonly string[]).includes(original.type)) return { error: 'badType' };
  const file = await shrink(original);
  if (file.size > UPLOAD_MAX_BYTES) return { error: 'tooBig' };
  try {
    const { data } = await browserApi<{ path: string; token: string; publicUrl: string }>(API_ROUTES.admin.uploadSignedUrl, {
      method: 'POST',
      body: { fileName: file.name, contentType: file.type, size: file.size },
    });
    const { error } = await (await getSupabaseBrowser('admin')).storage.from(STORAGE_BUCKET_PUBLIC_MEDIA).uploadToSignedUrl(data.path, data.token, file, { contentType: file.type });
    if (error) return { error: 'uploadFailed' };
    return { url: data.publicUrl };
  } catch {
    return { error: 'uploadFailed' };
  }
}
