import { describe, expect, it } from 'vitest';
import { allSame, bestIndexes, COMPARE_ROWS } from './compare-rows';

describe('compare rows', () => {
  it('finds best values and ignores ties / missing data', () => {
    expect(bestIndexes([5, 3, 3], 'min')).toEqual([1, 2]);
    expect(bestIndexes([5, null, 7], 'max')).toEqual([2]);
    expect(bestIndexes([4, 4], 'min')).toEqual([]);
    expect(bestIndexes([4, null], 'min')).toEqual([]);
  });
  it('detects identical rows for "only differences"', () => {
    expect(allSame([1, 1, '1'])).toBe(true);
    expect(allSame([null, 'x'])).toBe(false);
  });
  it('defines rows in display groups with best rules on tuition/TOPIK/scholarships', () => {
    expect(COMPARE_ROWS.filter((r) => r.best).map((r) => r.key)).toEqual(['feeLang', 'feeBach', 'topik', 'schol']);
  });
});
