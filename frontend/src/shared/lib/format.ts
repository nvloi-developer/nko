import { KRW_TO_VND_RATE } from '../constants/limits';

/** Pure money/number helpers. Locale strings come from the caller (next-intl locale). */
/** Rounded to 100,000 ₫ — it is a reference conversion, not a quote (mockup Tuition tooltip). */
export const krwToVnd = (krw: number): number => Math.round((krw * KRW_TO_VND_RATE) / 100_000) * 100_000;

export const formatNumber = (n: number, intlLocale: string): string => new Intl.NumberFormat(intlLocale).format(n);

export const formatKrw = (krw: number, intlLocale: string): string => `${new Intl.NumberFormat(intlLocale).format(krw)} ₩`;

export const formatVnd = (vnd: number, intlLocale: string): string => `${new Intl.NumberFormat(intlLocale).format(vnd)} ₫`;

/** Short VND for filter hints: 91 triệu / 91M. */
export const formatVndShort = (vnd: number, intlLocale: string): string =>
  new Intl.NumberFormat(intlLocale, { notation: 'compact', maximumFractionDigits: 0 }).format(vnd) + ' ₫';

export const initials = (name: string): string =>
  name.trim().split(/\s+/).slice(-2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';

const VN_TZ = 'Asia/Ho_Chi_Minh';
/** 02/12/2026 14:05 in Vietnam time (CMS tables, audit log). */
export const formatDateTime = (iso: string | Date, intlLocale = 'vi-VN'): string =>
  new Intl.DateTimeFormat(intlLocale, { timeZone: VN_TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
export const formatDate = (iso: string | Date, intlLocale = 'vi-VN'): string =>
  new Intl.DateTimeFormat(intlLocale, { timeZone: VN_TZ, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso));

/** Signed percent change vs the previous period; null when there is no baseline. */
export const percentChange = (current: number, previous: number): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
