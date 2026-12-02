import { describe, expect, it } from 'vitest';
import { loginHref, safeNextPath } from './next-path';

describe('safeNextPath', () => {
  it('accepts same-site paths', () => {
    expect(safeNextPath('/tai-khoan')).toBe('/tai-khoan');
    expect(safeNextPath('/truong-nganh?region=seoul')).toBe('/truong-nganh?region=seoul');
  });
  it('rejects external, protocol-relative and odd values', () => {
    for (const v of [null, '', 'https://evil.com', '//evil.com', '/\\evil.com', 'tai-khoan', '/a\nb']) expect(safeNextPath(v)).toBeNull();
  });
  it('rejects auth pages (loops) and the CMS', () => {
    for (const v of ['/dang-nhap', '/dang-ky', '/dang-ky/chon-loai-ho-so', '/dang-nhap?next=/x', '/auth/callback', '/admin']) expect(safeNextPath(v)).toBeNull();
  });
  it('builds a login href', () => {
    expect(loginHref('/dang-nhap', '/tai-khoan')).toBe('/dang-nhap?next=%2Ftai-khoan');
    expect(loginHref('/dang-nhap')).toBe('/dang-nhap');
  });
});
