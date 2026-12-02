import { Noto_Sans, Noto_Sans_KR, Noto_Serif_Display, Noto_Serif_KR } from 'next/font/google';

// Self-hosted at build time (no Google request at runtime). Mockup v1.3.0 typography.
export const fontSerif = Noto_Serif_Display({ subsets: ['latin', 'vietnamese'], weight: ['400', '500', '600'], variable: '--font-serif', display: 'swap' });
export const fontSans = Noto_Sans({ subsets: ['latin', 'vietnamese'], weight: ['400', '500', '600', '700'], variable: '--font-sans', display: 'swap' });
// Korean faces: not preloaded; the browser downloads only the unicode ranges a page actually shows.
export const fontSerifKr = Noto_Serif_KR({ weight: ['500', '700'], variable: '--font-serif-kr', display: 'swap', preload: false });
export const fontSansKr = Noto_Sans_KR({ weight: ['400', '500', '700'], variable: '--font-sans-kr', display: 'swap', preload: false });

export const fontVariables = [fontSerif.variable, fontSans.variable, fontSerifKr.variable, fontSansKr.variable].join(' ');
