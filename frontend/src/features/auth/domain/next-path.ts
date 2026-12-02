/**
 * Post-login redirect target from `?next=`. Only same-site absolute paths are allowed (no open redirect):
 * must start with a single "/", no protocol-relative "//", no backslash tricks, never an auth page (loop).
 */
const AUTH_PAGES = ['/dang-nhap', '/dang-ky', '/auth/'];

export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const v = raw.trim();
  if (!v.startsWith('/') || v.startsWith('//') || v.includes('\\') || /[\u0000-\u001f]/.test(v)) return null;
  if (v.startsWith('/admin')) return null;
  if (AUTH_PAGES.some((p) => v === p || v.startsWith(p.endsWith('/') ? p : `${p}/`) || v.startsWith(`${p}?`))) return null;
  return v;
}

/** Login URL that comes back to `path` afterwards. */
export const loginHref = (loginPath: string, next?: string | null) => (next ? `${loginPath}?next=${encodeURIComponent(next)}` : loginPath);
