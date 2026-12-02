import type { NextRequest, NextResponse } from 'next/server';
import { COOKIES, SESSION_COOKIE_MAX_AGE, VISITOR_COOKIE_MAX_AGE } from '@/shared/constants/storage-keys';

/** First-party anonymous ids for the CMS dashboard (nko-frontend §8). No personal data. */
export function setAnalyticsCookies(req: NextRequest, res: NextResponse): void {
  const base = { path: '/', sameSite: 'lax' as const, httpOnly: false, secure: req.nextUrl.protocol === 'https:' };
  const vid = req.cookies.get(COOKIES.visitor)?.value ?? crypto.randomUUID();
  const sid = req.cookies.get(COOKIES.session)?.value ?? crypto.randomUUID();
  res.cookies.set(COOKIES.visitor, vid, { ...base, maxAge: VISITOR_COOKIE_MAX_AGE });
  res.cookies.set(COOKIES.session, sid, { ...base, maxAge: SESSION_COOKIE_MAX_AGE }); // sliding 30 min
}
