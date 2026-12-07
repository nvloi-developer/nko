import { describe, expect, it } from 'vitest';
import { formatKrw, initials, krwToVnd, schoolInitials } from './format';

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
  it('builds school logo letters like the mockup', () => {
    expect(schoolInitials('Đại học Yonsei')).toBe('YS');
    expect(schoolInitials('Đại học Hanyang')).toBe('HY');
    expect(schoolInitials('Đại học Sejong')).toBe('SJ');
    expect(schoolInitials('Đại học Kyung Hee')).toBe('KH');
    expect(schoolInitials('Đại học Chung-Ang')).toBe('CA');
    expect(schoolInitials('Đại học Ngoại ngữ Hankuk')).toBe('HK');
    expect(schoolInitials('Yonsei University')).toBe('YS');
    expect(schoolInitials('[Mẫu] Đại học Yonsei')).toBe('YS');
    expect(schoolInitials('연세대학교')).toBe('연세');
  });
});
