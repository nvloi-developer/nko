import { MAX_COMPARE_SCHOOLS } from '@/shared/constants/limits';

/** A school picked for comparison. Name is a display snapshot, refreshed when the locale changes. */
export interface CompareItem {
  id: string;
  slug: string;
  name: string;
}

export type ToggleResult = { list: CompareItem[]; outcome: 'added' | 'removed' | 'full' };

/** Pure rules of the compare tray (max 3, no duplicates). */
export function toggleCompare(list: CompareItem[], item: CompareItem, max = MAX_COMPARE_SCHOOLS): ToggleResult {
  if (list.some((x) => x.id === item.id)) return { list: list.filter((x) => x.id !== item.id), outcome: 'removed' };
  if (list.length >= max) return { list, outcome: 'full' };
  return { list: [...list, item], outcome: 'added' };
}

export const sanitizeCompare = (v: unknown, max = MAX_COMPARE_SCHOOLS): CompareItem[] =>
  (Array.isArray(v) ? v : [])
    .filter((x): x is CompareItem => !!x && typeof x.id === 'string' && typeof x.slug === 'string' && typeof x.name === 'string')
    .filter((x, i, arr) => arr.findIndex((y) => y.id === x.id) === i)
    .slice(0, max);

/** Hint key for the tray head (1 → pick one more, 2 → ready, 3 → full). */
export const trayHintKey = (n: number): 'h1' | 'h2' | 'h3' => (n <= 1 ? 'h1' : n === 2 ? 'h2' : 'h3');
