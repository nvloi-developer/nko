import { ADMIN_PATH_PREFIX, BOT_USER_AGENT_PATTERN } from '../../../shared/domain/constants/limits';

/** Only anonymous website traffic counts: no /admin, no bots, cookies required. */
export function shouldRecordEvent(path: string, userAgent: string | undefined, visitorId?: string, sessionId?: string): boolean {
  if (!visitorId || !sessionId) return false;
  if (path.startsWith(ADMIN_PATH_PREFIX) || /^\/(vi|ko|en)\/admin/.test(path)) return false;
  if (!userAgent || BOT_USER_AGENT_PATTERN.test(userAgent)) return false;
  return true;
}

export function deviceTypeFromUserAgent(ua: string): 'mobile' | 'tablet' | 'desktop' {
  if (/ipad|tablet|kindle|silk/i.test(ua)) return 'tablet';
  if (/mobi|iphone|android/i.test(ua)) return 'mobile';
  return 'desktop';
}

/** Strip query strings so no personal data from URLs is stored. */
export function sanitizePath(path: string): string {
  return path.split('?')[0].split('#')[0].slice(0, 300) || '/';
}

/** Start of "N days ago" (00:00) in Asia/Ho_Chi_Minh (UTC+7, no DST). */
export function vnDayStart(now: Date, daysBack: number): Date {
  const VN_OFFSET_MS = 7 * 3600_000;
  const local = new Date(now.getTime() + VN_OFFSET_MS);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - VN_OFFSET_MS - daysBack * 86_400_000);
}
