import { describe, expect, it } from 'vitest';
import { daysBetween, formatDateOnly, vnTodayIso } from './vn-date';

describe('vn-date', () => {
  it('formats date-only values and counts days', () => {
    expect(formatDateOnly('2026-12-05T00:00:00.000Z')).toBe('05/12/2026');
    expect(daysBetween('2026-12-03', '2026-12-05T00:00:00.000Z')).toBe(2);
  });
  it('uses Vietnam time for today', () => {
    expect(vnTodayIso(new Date('2026-12-04T18:30:00Z'))).toBe('2026-12-05');
  });
});
