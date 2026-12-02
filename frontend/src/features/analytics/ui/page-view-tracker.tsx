'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useLocale } from 'next-intl';
import { trackEvent } from '../application/track-event';

/** Mounted in the (site) layout only — /admin is never tracked. */
export function PageViewTracker() {
  const pathname = usePathname();
  const locale = useLocale();
  useEffect(() => { trackEvent('PAGE_VIEW', { locale, path: pathname }); }, [pathname, locale]);
  return null;
}
