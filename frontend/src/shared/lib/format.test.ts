import { describe, expect, it } from 'vitest';
import { formatKrw, initials, krwToVnd } from './format';

describe('format', () => {
  it('converts KRW to a rounded VND reference', () => {
    expect(krwToVnd(7_200_000)).toBe(131_000_000);
  });
  it('formats KRW like the mockup', () => {
    expect(formatKrw(7_200_000, 'en-US')).toBe('7,200,000 ₩');
  });
  it('builds initials from the last two words', () => {
    expect(initials('Trần Minh Anh')).toBe('MA');
    expect(initials('  ')).toBe('?');
  });
});
