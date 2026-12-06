import { POST_STAGES } from '@/shared/constants/enums';

/** Cover colours per primary stage (generated cover when a post has no photo) — mockup v3. */
const STAGE_COLORS = ['#3B4A5E', '#4A3C26', '#2F4A3E', '#4A2F2F', '#36384A', '#3E3A2A'];
const GENERAL_COLOR = '#2A2721';
/** Korean glyph on generated covers, by post type. */
const CATEGORY_GLYPHS: Record<string, string> = { guide: '안내', scholarship: '장학', cost: '비용', story: '이야기' };

export const coverColor = (stages: number[]) => (stages.length ? STAGE_COLORS[(stages[0] - 1) % STAGE_COLORS.length] : GENERAL_COLOR);
export const coverGlyph = (categoryCode: string) => CATEGORY_GLYPHS[categoryCode] ?? '한국';

export const isStage = (n: unknown): n is number => typeof n === 'number' && (POST_STAGES as readonly number[]).includes(n);
export const parseStage = (v: string | string[] | undefined | null): number | null => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return isStage(n) ? n : null;
};

/** Stage the article is read "from": the one the reader came from when the post has it, else the primary stage. */
export const currentStage = (stages: number[], from: number | null): number | null =>
  from && stages.includes(from) ? from : (stages[0] ?? null);

export const authorInitials = (nickname: string) =>
  nickname.trim().split(/\s+/).slice(-2).map((w) => w[0] ?? '').join('').toUpperCase();

/** Reference rate for the "≈ VND" hint on ₩ amounts (mockup: 1 ₩ ≈ 18.2 ₫). */
export const KRW_TO_VND = 18.2;
export const vndMillions = (krw: number) => Math.round((krw * KRW_TO_VND) / 100_000) / 10;

/** Days left until a YYYY-MM-DD deadline (local date, never negative). */
export function daysUntil(deadline: string, today = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(deadline);
  if (!m) return null;
  const end = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000));
}
