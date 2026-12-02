/* eslint-disable @next/next/no-img-element -- LCP hero photo with SVG fallback when the file is missing */
'use client';
import { useState } from 'react';
import { SITE_IMAGES } from '@/shared/constants/site';

// Deterministic skyline (same PRNG as the mockup) so server and client render identical markup.
function buildCity() {
  let x = 9301;
  const rnd = () => (x = (x * 9301 + 49297) % 233280) / 233280;
  const blocks: [number, number, number, number][] = [];
  const windows: [number, number][] = [];
  for (let px = 0; px < 1440; ) {
    const w = 26 + rnd() * 54, h = 60 + rnd() * 150, y = 520 - h;
    blocks.push([Math.round(px), Math.round(y), Math.round(w), Math.round(h + 40)]);
    for (let wy = y + 10; wy < 505; wy += 13) for (let wx = px + 5; wx < px + w - 6; wx += 9) if (rnd() < 0.16) windows.push([Math.round(wx), Math.round(wy)]);
    px += w + 2;
  }
  return { blocks, windows };
}
const CITY = buildCity();

function SceneSvg() {
  return (
    <svg className="scene" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="nko-sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#15161B" /><stop offset=".55" stopColor="#2A251E" /><stop offset="1" stopColor="#4A3926" /></linearGradient>
        <radialGradient id="nko-mg" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(1110 150) scale(260)"><stop offset="0" stopColor="#E9D7B0" stopOpacity=".22" /><stop offset="1" stopColor="#E9D7B0" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="1440" height="640" fill="url(#nko-sk)" />
      <circle cx="1110" cy="150" r="260" fill="url(#nko-mg)" /><circle cx="1110" cy="150" r="24" fill="#EADFC6" opacity=".55" />
      <path d="M0 430 C160 360 260 390 380 350 C520 300 610 360 720 330 C860 290 980 350 1100 320 C1230 290 1330 340 1440 310 V640 H0Z" fill="#221F1A" />
      <path d="M840 360 C900 300 960 280 1010 282 C1070 284 1120 320 1180 360Z" fill="#1C1A16" />
      <g fill="#1C1A16"><rect x="1003" y="170" width="6" height="115" /><rect x="996" y="196" width="20" height="16" rx="3" /><rect x="999" y="186" width="14" height="10" rx="2" /><rect x="1005" y="128" width="2" height="44" /></g>
      <circle cx="1006" cy="129" r="2.5" fill="#E2B76C" />
      <g fill="#171511">{CITY.blocks.map(([bx, by, bw, bh], i) => <rect key={i} x={bx} y={by} width={bw} height={bh} />)}</g>
      <g fill="#D9B272" opacity=".55">{CITY.windows.map(([wx, wy], i) => <rect key={i} x={wx} y={wy} width="3" height="5" />)}</g>
      <path d="M-20 640 V585 C200 586 420 560 560 528 C600 560 640 574 700 580 C620 584 560 600 520 640Z" fill="#0E0D0A" />
      <path d="M-20 585 C200 586 420 560 560 528" fill="none" stroke="#B08D57" strokeOpacity=".35" strokeWidth="1.5" />
      <rect width="1440" height="640" fill="#0E0D0A" opacity=".38" />
    </svg>
  );
}

/** Full-bleed Seoul night background (hero, CTA band, auth art). Illustrative photo, SVG when the photo is unavailable. */
export function Scene({ priority }: { priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <SceneSvg />
      {!failed && (
        <img className="scene-img" src={SITE_IMAGES.seoulNight} alt="" aria-hidden loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" onError={() => setFailed(true)} />
      )}
    </>
  );
}
