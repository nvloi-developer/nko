import { describe, expect, it } from 'vitest';
import { slugify, SLUG_PATTERN } from './slugify';
import { toApiRange } from './date-range';
import { percentChange } from './format';

describe('slugify', () => {
  it('strips Vietnamese diacritics', () => {
    expect(slugify('Đại học Quốc gia Seoul')).toBe('dai-hoc-quoc-gia-seoul');
    expect(slugify('  Hàn Quốc — 2026!! ')).toBe('han-quoc-2026');
    expect(SLUG_PATTERN.test(slugify('Trường Đại học Kyung Hee'))).toBe(true);
  });
});

describe('toApiRange', () => {
  it('makes "to" exclusive at the next VN midnight', () => {
    expect(toApiRange('2026-12-01', '2026-12-02')).toEqual({ from: '2026-12-01T00:00:00+07:00', to: '2026-12-02T17:00:00.000Z' });
    expect(toApiRange('', 'bad')).toEqual({});
  });
});

describe('percentChange', () => {
  it('handles baseline 0', () => {
    expect(percentChange(110, 100)).toBe(10);
    expect(percentChange(5, 0)).toBeNull();
  });
});
