/* eslint-disable @next/next/no-img-element -- CMS images of unknown size */
'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/** Lazy gallery + keyboard lightbox (loaded only when the tab opens). */
export function SchoolGallery({ media, schoolName }: { media: { id: string; url: string; altText: string | null }[]; schoolName: string }) {
  const t = useTranslations('schoolDetail');
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen((i) => (i == null ? i : (i + 1) % media.length));
      if (e.key === 'ArrowLeft') setOpen((i) => (i == null ? i : (i - 1 + media.length) % media.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, media.length]);
  return (
    <>
      <div className="gallery">
        {media.slice(0, 5).map((m, i) => (
          <button key={m.id} type="button" onClick={() => setOpen(i)} aria-label={t('photoOf', { i: i + 1, n: media.length })}>
            <img src={m.url} alt={m.altText ?? schoolName} loading="lazy" decoding="async" />
          </button>
        ))}
      </div>
      {open != null && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={t('photoOf', { i: open + 1, n: media.length })} onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <img src={media[open].url} alt={media[open].altText ?? schoolName} />
          <button type="button" className="lb-btn" style={{ top: 16, right: 16 }} aria-label={t('lightboxClose')} onClick={() => setOpen(null)} autoFocus><X className="i" /></button>
          {media.length > 1 && <>
            <button type="button" className="lb-btn" style={{ left: 16, top: '50%' }} aria-label={t('prev')} onClick={() => setOpen((open - 1 + media.length) % media.length)}><ChevronLeft className="i" /></button>
            <button type="button" className="lb-btn" style={{ right: 16, top: '50%' }} aria-label={t('next')} onClick={() => setOpen((open + 1) % media.length)}><ChevronRight className="i" /></button>
          </>}
        </div>
      )}
    </>
  );
}
