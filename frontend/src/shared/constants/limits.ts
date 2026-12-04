// Same values as backend shared/domain/constants/limits.ts where both sides need them.
export const FEATURED_SCHOOLS_LIMIT = 6;
export const MAX_COMPARE_SCHOOLS = 3;
export const MIN_COMPARE_SCHOOLS = 2;
export const SCHOOL_PAGE_SIZE = 12;
export const PICKER_PAGE_SIZE = 50;
export const SITEMAP_PAGE_SIZE = 50;
/** Max ids per GET /public/schools/cards (backend MAX_CARD_IDS). */
export const MAX_CARD_IDS = 100;
export const ADMIN_PAGE_SIZE = 20;
export const KEYWORD_DEBOUNCE_MS = 300;
export const SEARCH_TRACK_DEBOUNCE_MS = 1200;
export const PASSWORD_MIN_LENGTH = 8;
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const STORAGE_BUCKET_PUBLIC_MEDIA = 'public-media';
export const UPLOAD_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'] as const;

/** Reference exchange rate (v1 hard-coded, shown as "tỉ giá tham khảo"). MASTER_PROMPT §2.5. */
export const KRW_TO_VND_RATE = 18.2;

/** Annual tuition bands (KRW) — keys equal backend TUITION_RANGES. */
export const TUITION_RANGES = {
  UNDER_5M: { min: null, max: 5_000_000 },
  FROM_5M_TO_7M: { min: 5_000_000, max: 7_000_000 },
  FROM_7M_TO_9M: { min: 7_000_000, max: 9_000_000 },
  OVER_9M: { min: 9_000_000, max: null },
} as const;
export type TuitionRange = keyof typeof TUITION_RANGES;
export const TUITION_RANGE_KEYS = Object.keys(TUITION_RANGES) as TuitionRange[];

/** Revalidate window for public data; CMS edits revalidate tags immediately. */
export const PUBLIC_REVALIDATE_SECONDS = 3600;

// Hồ sơ du học — mirrors backend shared/domain/constants/limits.ts
export const DOSSIER_FILE_MAX_BYTES = 10 * 1024 * 1024;
export const DOSSIER_FILE_ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const;
export const DOCUMENT_FORM_ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;
/** A status change can be undone (and its email cancelled) for this long. */
export const DOSSIER_UNDO_WINDOW_MS = 5 * 60_000;
export const DOSSIER_STALE_DAYS = 7;
