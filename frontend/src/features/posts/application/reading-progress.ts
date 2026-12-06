import { STORAGE_KEYS } from '@/shared/constants/storage-keys';
import { browserStorage } from '@/shared/lib/storage';

/** "Đọc tiếp": how far the reader got in each article (this browser only). Kept for 30 days, max 10 posts. */
export interface ReadingEntry { pct: number; left: number; at: number }
type ReadingMap = Record<string, ReadingEntry>;

const MAX = 10;
const TTL = 30 * 86_400_000;

export function readProgress(now = Date.now()): ReadingMap {
  const m = browserStorage.get<ReadingMap>(STORAGE_KEYS.readingProgress, {});
  return Object.fromEntries(Object.entries(m ?? {}).filter(([, v]) => v && typeof v.pct === 'number' && now - v.at < TTL));
}

/** Unfinished articles, most recent first. */
export function unfinished(limit = 2): [string, ReadingEntry][] {
  return Object.entries(readProgress()).filter(([, v]) => v.pct >= 10 && v.pct < 90).sort((a, b) => b[1].at - a[1].at).slice(0, limit);
}

export function saveProgress(postId: string, pct: number, minutes: number): void {
  const m = readProgress();
  const p = Math.round(Math.min(100, Math.max(0, pct)));
  m[postId] = { pct: p, left: Math.max(1, Math.ceil(minutes * (1 - p / 100))), at: Date.now() };
  const kept = Object.entries(m).sort((a, b) => b[1].at - a[1].at).slice(0, MAX);
  browserStorage.set(STORAGE_KEYS.readingProgress, Object.fromEntries(kept));
}
