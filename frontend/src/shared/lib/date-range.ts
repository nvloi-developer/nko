/**
 * Date inputs (yyyy-mm-dd, inclusive, Vietnam time) → API range: `from` inclusive, `to` exclusive (next day 00:00 +07:00).
 * Backend filters use createdAt >= from AND createdAt < to.
 */
export function toApiRange(from?: string, to?: string): { from?: string; to?: string } {
  const out: { from?: string; to?: string } = {};
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) out.from = `${from}T00:00:00+07:00`;
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    const d = new Date(`${to}T00:00:00+07:00`);
    d.setUTCDate(d.getUTCDate() + 1);
    out.to = d.toISOString();
  }
  return out;
}
