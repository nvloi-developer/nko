/* eslint-disable @next/next/no-img-element -- remote CMS images of unknown size; next/image used for page heroes */
'use client';
import { useState } from 'react';

const glyph = (koreanName: string) => koreanName.replace(/대학교$|대학$/, '').slice(0, 2);

/** School cover: photo when present, otherwise the mockup's charcoal art with a hanok roof line + Korean glyph. */
export function SchoolArt({ coverUrl, koreanName, big, alt = '', priority }: { coverUrl: string | null; koreanName: string; big?: boolean; alt?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`art ${big ? 'big' : ''}`} style={{ ['--c1' as string]: '#3B4A5E' }}>
      {coverUrl && !failed && (
        <img className="ph-img" src={coverUrl} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : undefined} onError={() => setFailed(true)} />
      )}
      <svg className="roof" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden>
        <path d="M0 52 C60 50 110 40 150 14 C190 40 240 50 300 52" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M30 54 H270" stroke="currentColor" strokeWidth="1" />
      </svg>
      <span className="gl" aria-hidden>{glyph(koreanName)}</span>
    </div>
  );
}
