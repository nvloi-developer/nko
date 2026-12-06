export const FEATURED_SCHOOLS_LIMIT = 6;
export const SIMILAR_SCHOOLS_LIMIT = 3;
export const MAX_COMPARE_SCHOOLS = 3;
export const MIN_COMPARE_SCHOOLS = 2;
export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;
export const ADMIN_DEFAULT_PAGE_SIZE = 20;
export const EXPORT_MAX_ROWS = 50_000;
export const PERMISSION_CACHE_TTL_MS = 30_000;
export const JWKS_CACHE_MAX_AGE_MS = 10 * 60_000;

export const RATE_LIMITS = {
  DEFAULT: { ttlMs: 60_000, limit: 120 },
  LEAD_SUBMIT: { ttlMs: 10 * 60_000, limit: 5 },
  ANALYTICS: { ttlMs: 60_000, limit: 60 },
  POST_FEEDBACK: { ttlMs: 10 * 60_000, limit: 10 },
} as const;

export const ANALYTICS_TIMEZONE = 'Asia/Ho_Chi_Minh';
export const DASHBOARD_TREND_DAYS = 30;
export const DASHBOARD_TOP_SCHOOLS_LIMIT = 5;
export const DASHBOARD_RANGES = { today: 1, '7d': 7, '30d': 30 } as const;
export type DashboardRange = keyof typeof DASHBOARD_RANGES;

/** Analytics: bots are dropped before writing. */
export const BOT_USER_AGENT_PATTERN =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|headless|lighthouse|pingdom|uptime|curl|wget|python-requests|axios/i;
export const ADMIN_PATH_PREFIX = '/admin';

export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const UPLOAD_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'] as const;
export const STORAGE_BUCKET_PUBLIC_MEDIA = 'public-media';

export const PASSWORD_MIN_LENGTH = 8;

// ───────────── Leads & dossiers ─────────────
/** A web lead still "Mới" after this long is flagged red. */
export const LEAD_NEW_FLAG_HOURS = 24;
/** An open dossier with no status change for this long counts as stale on the dashboard. */
export const DOSSIER_STALE_DAYS = 7;
/** Status emails wait this long so staff can undo a wrong move. */
export const DOSSIER_UNDO_WINDOW_MS = 5 * 60_000;
export const STORAGE_BUCKET_DOSSIER_FILES = 'dossier-files';
export const DOSSIER_FILE_MAX_BYTES = 10 * 1024 * 1024;
export const DOSSIER_FILE_ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const;
export const DOCUMENT_FORM_ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;
/** Signed links to view a private file live this long. */
export const DOSSIER_FILE_VIEW_TTL_SECONDS = 60;
export const OUTBOX_POLL_INTERVAL_MS = 30_000;
export const OUTBOX_BATCH_SIZE = 20;
export const OUTBOX_MAX_ATTEMPTS = 5;
export const SCHEDULED_POSTS_POLL_INTERVAL_MS = 60_000;
export const DOSSIER_CODE_PREFIX = 'HS';
