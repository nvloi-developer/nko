import { API_ROUTES } from '@/shared/constants/api-routes';
import { COOKIES } from '@/shared/constants/storage-keys';
import type { AnalyticsEventType } from '@/shared/constants/enums';

const readCookie = (name: string): string | undefined =>
  typeof document === 'undefined' ? undefined : document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.split('=')[1];

export interface TrackPayload {
  locale: string;
  path?: string;
  schoolId?: string;
  postId?: string;
  metadata?: Record<string, unknown>;
}

/** Fire-and-forget event for the CMS dashboard (never blocks the UI, never sends personal data). */
export function trackEvent(type: AnalyticsEventType, p: TrackPayload): void {
  if (typeof window === 'undefined') return;
  const body = JSON.stringify({
    type,
    path: p.path ?? window.location.pathname,
    locale: p.locale,
    schoolId: p.schoolId,
    postId: p.postId,
    metadata: p.metadata,
    referrer: document.referrer || undefined,
    visitorId: readCookie(COOKIES.visitor),
    sessionId: readCookie(COOKIES.session),
  });
  const url = `/api/v1${API_ROUTES.public.analyticsEvents}`;
  try {
    if (navigator.sendBeacon?.(url, new Blob([body], { type: 'application/json' }))) return;
  } catch {
    /* fall through */
  }
  void fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => undefined);
}
