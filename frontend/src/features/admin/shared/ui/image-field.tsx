'use client';
/* eslint-disable @next/next/no-img-element -- CMS previews of Supabase Storage URLs */
import { useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ImagePlus, Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { useToast } from '@/shared/ui/toast';
import { uploadImage } from '../infrastructure/media-upload';

/** Hook used by single image fields and the gallery: validates, shrinks, uploads, toasts errors. */
export function useImageUpload() {
  const t = useTranslations('admin.media');
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const upload = async (files: FileList | File[]): Promise<string[]> => {
    setBusy(true);
    const urls: string[] = [];
    for (const f of Array.from(files)) {
      const r = await uploadImage(f);
      if ('url' in r) urls.push(r.url);
      else toast.show(t(r.error), 'error');
    }
    setBusy(false);
    if (urls.length) toast.show(t('uploaded'), 'success');
    return urls;
  };
  return { upload, busy };
}

/** Drop zone (.upload): click or drag files. */
export function DropZone({ onFiles, busy, multiple, disabled, children }: { onFiles: (f: FileList) => void; busy?: boolean; multiple?: boolean; disabled?: boolean; children: ReactNode }) {
  const t = useTranslations('admin.media');
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  if (disabled) return null;
  return (
    <div className={`upload ${drag ? 'drag' : ''}`} role="button" tabIndex={0} aria-busy={busy || undefined}
      onClick={() => input.current?.click()} onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files); }}>
      <ImagePlus className="i" aria-hidden /><br />{busy ? t('uploading') : children}
      <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp,image/svg+xml" multiple={multiple} onChange={(e) => { if (e.target.files?.length) onFiles(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

/** Logo / cover: preview + replace/remove. */
export function ImageField({ label, value, onChange, square, disabled }: { label: string; value: string | null; onChange: (url: string | null) => void; square?: boolean; disabled?: boolean }) {
  const t = useTranslations('admin.media');
  const { upload, busy } = useImageUpload();
  const pick = async (files: FileList) => { const [u] = await upload([files[0]]); if (u) onChange(u); };
  return (
    <div>
      <div className="small bold" style={{ marginBottom: 6 }}>{label}</div>
      {value ? (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className={`thumb ${square ? 'square' : ''}`}><img src={value} alt="" /></div>
          {!disabled && <div className="row between" style={{ padding: '8px 10px' }}>
            <label className="small bold" style={{ cursor: 'pointer', color: 'var(--brand-ink)' }}>{busy ? t('uploading') : t('replace')}<input type="file" hidden accept="image/jpeg,image/png,image/webp,image/svg+xml" onChange={(e) => e.target.files?.length && void pick(e.target.files)} /></label>
            <Button variant="outline" size="xs" onClick={() => onChange(null)} aria-label={t('remove')}><Trash2 className="i" /></Button>
          </div>}
        </div>
      ) : (
        <DropZone onFiles={(f) => void pick(f)} busy={busy} disabled={disabled}>{label}</DropZone>
      )}
    </div>
  );
}
