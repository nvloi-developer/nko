import { isLoopbackAddress } from './loopback';

describe('isLoopbackAddress', () => {
  it('accepts IPv4, IPv6 and mapped loopback', () => {
    expect(isLoopbackAddress('127.0.0.1')).toBe(true);
    expect(isLoopbackAddress('::1')).toBe(true);
    expect(isLoopbackAddress('::ffff:127.0.0.1')).toBe(true);
  });
  it('rejects visitor and missing addresses', () => {
    expect(isLoopbackAddress('203.0.113.7')).toBe(false);
    expect(isLoopbackAddress('::ffff:203.0.113.7')).toBe(false);
    expect(isLoopbackAddress(undefined)).toBe(false);
  });
});
