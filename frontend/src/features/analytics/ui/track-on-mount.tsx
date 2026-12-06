'use client';
import { useEffect } from 'react';
import { useLocale } from 'next-intl';
import type { AnalyticsEventType } from '@/shared/constants/enums';
import { trackEvent } from '../application/track-event';

/** Drop-in for Server Components (e.g. SCHOOL_VIEW on the detail page). */
export function TrackOnMount({ type, schoolId, postId }: { type: AnalyticsEventType; schoolId?: string; postId?: string }) {
  const locale = useLocale();
  useEffect(() => { trackEvent(type, { locale, schoolId, postId }); }, [type, schoolId, postId, locale]);
  return null;
}
