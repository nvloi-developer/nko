/**
 * Deterministic randomness for the seed: the same SEED always produces the same data,
 * so re-running `npm run seed` rewrites identical rows instead of piling up new ones.
 */
import { createHash } from 'node:crypto';

export type Rng = () => number;

/** mulberry32 — tiny, fast, good enough for fake data. */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const int = (r: Rng, min: number, max: number) => min + Math.floor(r() * (max - min + 1));
export const chance = (r: Rng, p: number) => r() < p;
export const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];

export function weighted<T>(r: Rng, entries: readonly (readonly [T, number])[]): T {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [v, w] of entries) {
    if ((x -= w) < 0) return v;
  }
  return entries[entries.length - 1][0];
}

/** k distinct items (order randomised). */
export function sample<T>(r: Rng, xs: readonly T[], k: number): T[] {
  const copy = [...xs];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.max(0, Math.min(k, copy.length)));
}

/** Round to a "price-looking" number (e.g. 3,450,000 → 3,450,000 / 3,437,912 → 3,450,000). */
export const roundTo = (n: number, step: number) => Math.round(n / step) * step;

/**
 * Stable UUID for seed-generated rows. Every one starts with "5eed" so the seed can find and
 * replace exactly its own demo rows on the next run without touching real CMS/website data.
 */
export const SEED_UUID_PREFIX = '5eed';
export function seedUuid(...parts: (string | number)[]): string {
  const h = createHash('sha1').update(parts.join(':')).digest('hex');
  const v = `${SEED_UUID_PREFIX}${h.slice(4, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${((parseInt(h[16], 16) & 0x3) | 0x8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
  return v;
}

/** "Nguyễn Văn Đức" → "nguyen van duc" */
export const ascii = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export const DAY_MS = 86_400_000;
