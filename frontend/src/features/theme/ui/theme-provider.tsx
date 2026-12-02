'use client';
import type { ReactNode } from 'react';
import { ThemeProvider as NextThemes } from 'next-themes';

/** Light/Dark for the website (nko-frontend §5c). The CMS forces light. */
export function ThemeProvider({ children, forcedTheme }: { children: ReactNode; forcedTheme?: 'light' }) {
  return <NextThemes attribute="class" defaultTheme="system" enableSystem forcedTheme={forcedTheme} disableTransitionOnChange>{children}</NextThemes>;
}
