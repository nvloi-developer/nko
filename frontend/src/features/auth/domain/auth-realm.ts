/**
 * Two independent sign-in sessions in one browser: the website (students) and the CMS (staff).
 * Each realm keeps its Supabase session in its own cookie, so signing in or out of /admin never
 * touches the student session on the website, and vice versa.
 */
export type AuthRealm = 'site' | 'admin';

export const AUTH_COOKIE_NAME: Record<AuthRealm, string> = { site: 'sb-nko-site', admin: 'sb-nko-admin' };

export const realmOfPath = (pathname: string): AuthRealm => (pathname === '/admin' || pathname.startsWith('/admin/') ? 'admin' : 'site');

/** Cookie belongs to the realm (incl. chunked ".0/.1" and PKCE "-code-verifier" cookies). */
export const isRealmCookie = (cookieName: string, realm: AuthRealm) => cookieName.startsWith(AUTH_COOKIE_NAME[realm]);
