/* eslint-disable @next/next/no-img-element */
'use client';
import { useState } from 'react';
import { SITE_IMAGES } from '@/shared/constants/site';

/** About section photo (hanok, illustrative) with the charcoal art fallback. */
export function AboutArt({ caption, alt }: { caption: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="about-art">
      <div className="art big" style={{ ['--c1' as string]: '#3B4A5E' }}>
        {!failed && <img className="ph-img" src={SITE_IMAGES.hanok} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} />}
        <svg className="roof" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden><path d="M0 52 C60 50 110 40 150 14 C190 40 240 50 300 52" fill="none" stroke="currentColor" strokeWidth="1.2" /><path d="M30 54 H270" stroke="currentColor" strokeWidth="1" /></svg>
        <span className="gl" aria-hidden>한국</span>
      </div>
      <span className="cap">{caption}</span>
    </div>
  );
}
