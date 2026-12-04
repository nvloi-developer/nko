// Date-only values (@db.Date columns arrive as "2026-12-05T00:00:00.000Z") and "today" in Vietnam time.
const VN_TZ = 'Asia/Ho_Chi_Minh';

/** Today's date in Vietnam as "YYYY-MM-DD". */
export const vnTodayIso = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: VN_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

/** "2026-12-05T00:00:00.000Z" → "2026-12-05" (also accepts a plain date). */
export const dateOnly = (iso: string): string => iso.slice(0, 10);

/** "2026-12-05…" → "05/12/2026". */
export const formatDateOnly = (iso: string): string => {
  const [y, m, d] = dateOnly(iso).split('-');
  return `${d}/${m}/${y}`;
};

/** Whole days from a to b (both "YYYY-MM-DD"). */
export const daysBetween = (a: string, b: string): number =>
  Math.round((Date.parse(`${dateOnly(b)}T00:00:00Z`) - Date.parse(`${dateOnly(a)}T00:00:00Z`)) / 86_400_000);

/** Whole days since a timestamp (for "đứng yên N ngày"). */
export const daysSince = (iso: string, now: Date = new Date()): number => Math.max(0, Math.floor((now.getTime() - Date.parse(iso)) / 86_400_000));
