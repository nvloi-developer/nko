'use client';
/* eslint-disable @next/next/no-img-element -- CMS previews of Supabase Storage URLs */
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/features/admin/shared/ui/confirm-dialog';
import { DropZone, useImageUpload } from '@/features/admin/shared/ui/image-field';
import { SortableList } from '@/features/admin/shared/ui/sortable-list';
import { newKey } from '../../domain/school-form';
import type { SchoolTabProps } from './tab-props';

/** Tab "Ảnh": upload several images, caption = alt text, drag/↑↓ to order (first = first in gallery). */
export function MediaTab({ f, update, readOnly }: SchoolTabProps) {
  const t = useTranslations('admin');
  const { upload, busy } = useImageUpload();
  const [toRemove, setToRemove] = useState<string | null>(null);
  const add = async (files: FileList) => {
    const urls = await upload(files);
    if (urls.length) update((s) => ({ ...s, media: [...s.media, ...urls.map((url) => ({ key: newKey(), url, altText: '' }))] }));
  };

  return (
    <div className="card" style={{ padding: 18 }}>
      <b style={{ color: 'var(--heading)' }}>{t('media.title')}</b>
      <div className="mt16"><DropZone multiple busy={busy} disabled={readOnly} onFiles={(fl) => void add(fl)}>{t('media.drop')}</DropZone></div>
      {f.media.length === 0 ? <p className="small muted mt16">{t('media.empty')}</p> : (
        <SortableList items={f.media} disabled={readOnly} keyOf={(m) => m.key} onReorder={(media) => update((s) => ({ ...s, media }))} render={(m, i) => (
          <div className="media-row">
            <img src={m.url} alt={m.altText} loading="lazy" />
            <input className="inp" aria-label={`${t('media.alt')} ${i + 1}`} placeholder={t('media.alt')} disabled={readOnly} value={m.altText}
              onChange={(e) => update((s) => ({ ...s, media: s.media.map((x) => (x.key === m.key ? { ...x, altText: e.target.value } : x)) }))} />
            {!readOnly && <Button variant="outline" size="xs" style={{ color: 'var(--danger)', flex: 'none' }} aria-label={t('media.remove')} onClick={() => setToRemove(m.key)}><Trash2 className="i" /></Button>}
          </div>
        )} />
      )}
      <p className="xs muted mt8">{t('media.altHint')}</p>
      <ConfirmDialog open={!!toRemove} onOpenChange={(v) => !v && setToRemove(null)} title={t('media.removeT')} description={t('media.removeD')}
        onConfirm={() => { update((s) => ({ ...s, media: s.media.filter((x) => x.key !== toRemove) })); setToRemove(null); }} />
    </div>
  );
}
