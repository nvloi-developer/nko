/**
 * Masks personal data and secrets before anything reaches the console (project rule:
 * never log phone, email, token or password). Used by the HTTP and SQL loggers.
 */
const SENSITIVE_KEY = /pass(word)?|token|secret|authorization|cookie|api[-_]?key|service[-_]?role|phone|email|otp/i;
const EMAIL = /[^\s@"']+@[^\s@"']+\.[a-z]{2,}/gi;
const PHONE = /(?<![\w-])\+?\d[\d\s.-]{7,}\d(?![\w-])/g;
const JWT = /\beyJ[\w-]+\.[\w-]+\.[\w-]+/g;
const MASK = '***';
const MAX_STRING = 300;
const MAX_ITEMS = 20;
const MAX_DEPTH = 5;

/** Masks emails, phone numbers and JWTs inside free text; keeps UUIDs and dates readable. */
export function redactText(s: string): string {
  const out = s.replace(JWT, MASK).replace(EMAIL, MASK).replace(PHONE, (m) => (/^\d{4}-\d{2}-\d{2}/.test(m) ? m : MASK));
  return out.length > MAX_STRING ? `${out.slice(0, MAX_STRING)}…(+${out.length - MAX_STRING})` : out;
}

/** Deep copy with sensitive keys masked, long strings/arrays shortened. */
export function redact(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return redactText(value);
  if (typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString();
  if (depth >= MAX_DEPTH) return '[…]';
  if (Array.isArray(value)) {
    const items = value.slice(0, MAX_ITEMS).map((v) => redact(v, depth + 1));
    return value.length > MAX_ITEMS ? [...items, `…(+${value.length - MAX_ITEMS})`] : items;
  }
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, SENSITIVE_KEY.test(k) ? MASK : redact(v, depth + 1)]),
  );
}
