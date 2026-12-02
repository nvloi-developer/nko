'use client';
import { useEffect } from 'react';
import { useLocale } from 'next-intl';
import type { AnalyticsEventType } from '@/shared/constants/enums';
import { trackEvent } from '../application/track-event';

/** Drop-in for Server Components (e.g. SCHOOL_VIEW on the detail page). */
export function TrackOnMount({ type, schoolId }: { type: AnalyticsEventType; schoolId?: string }) {
  const locale = useLocale();
  useEffect(() => { trackEvent(type, { locale, schoolId }); }, [type, schoolId, locale]);
  return null;
}
