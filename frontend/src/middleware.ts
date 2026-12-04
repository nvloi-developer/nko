import createIntlMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from '@/i18n/routing';
import { applyCookies, refreshSupabaseSession } from '@/features/auth/infrastructure/supabase-middleware';
import { realmOfPath } from '@/features/auth/domain/auth-realm';
import { setAnalyticsCookies } from '@/features/analytics/infrastructure/analytics-cookies';

const intl = createIntlMiddleware(routing);

/** /admin and /auth are not localised; the website gets locale routing + analytics cookies. */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isSite = !pathname.startsWith('/admin') && !pathname.startsWith('/auth');
  // Website and CMS keep separate sessions; refresh only the one this page uses.
  const refreshed = await refreshSupabaseSession(req, realmOfPath(pathname));
  const res = isSite ? intl(req) : NextResponse.next({ request: req });
  applyCookies(res, refreshed);
  if (isSite) setAnalyticsCookies(req, res);
  return res;
}

export const config = {
  // Skip API, Next internals and files with an extension (images, fonts, robots.txt, sitemap.xml…)
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
