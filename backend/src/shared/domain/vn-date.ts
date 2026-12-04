/** Vietnam has no DST: UTC+7 all year. */
const VN_OFFSET_MS = 7 * 3600_000;

/** Today's VN calendar date as a UTC-midnight Date — the same shape Prisma returns for @db.Date columns. */
export function vnToday(now: Date): Date {
  const local = new Date(now.getTime() + VN_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
}

/** Formats a timestamp as dd/MM/yyyy HH:mm in VN time (emails, exports). */
export function formatVn(d: Date, withTime = true): string {
  const l = new Date(d.getTime() + VN_OFFSET_MS);
  const p = (n: number) => String(n).padStart(2, '0');
  const date = `${p(l.getUTCDate())}/${p(l.getUTCMonth() + 1)}/${l.getUTCFullYear()}`;
  return withTime ? `${date} ${p(l.getUTCHours())}:${p(l.getUTCMinutes())}` : date;
}
