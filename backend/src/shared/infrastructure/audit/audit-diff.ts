const SENSITIVE_KEYS = /password|token|secret/i;

type Snapshot = Record<string, unknown> | null;

/** Keeps only changed fields and strips sensitive keys. Returns null when nothing is left. */
export function auditDiff(before: Snapshot, after: Snapshot): { before: Snapshot; after: Snapshot } | null {
  const clean = (o: Snapshot): Snapshot =>
    o ? Object.fromEntries(Object.entries(o).filter(([k]) => !SENSITIVE_KEYS.test(k))) : null;
  const b = clean(before);
  const a = clean(after);
  if (!b || !a) return b || a ? { before: b, after: a } : null;
  const keys = new Set([...Object.keys(b), ...Object.keys(a)]);
  const outB: Record<string, unknown> = {};
  const outA: Record<string, unknown> = {};
  for (const k of keys) {
    if (JSON.stringify(b[k]) !== JSON.stringify(a[k])) {
      outB[k] = b[k];
      outA[k] = a[k];
    }
  }
  return Object.keys(outA).length ? { before: outB, after: outA } : null;
}
