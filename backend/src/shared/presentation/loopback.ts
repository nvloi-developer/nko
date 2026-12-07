/** True for this host's own addresses (IPv4, IPv6 and IPv4-mapped IPv6). Missing address counts as not loopback. */
export function isLoopbackAddress(ip: string | undefined): boolean {
  if (!ip) return false;
  const v4 = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  return v4 === '::1' || /^127\./.test(v4);
}
