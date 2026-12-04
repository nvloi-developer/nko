import { redact, redactText } from './redact';

describe('redact', () => {
  it('masks sensitive keys at any depth', () => {
    expect(redact({ fullName: 'An', phone: '0912345678', nested: { email: 'a@b.vn', password: 'x' } })).toEqual({
      fullName: 'An', phone: '***', nested: { email: '***', password: '***' },
    });
  });
  it('masks emails, phones and JWTs inside text but keeps uuids, dates and numbers', () => {
    const uuid = '5eed1175-67cc-424e-93e8-1ca3ba60d6f3';
    expect(redactText(`["a@b.vn","+84912345678","${uuid}","2026-12-04T10:00:00.000Z",30,"eyJa.eyJb.sig"]`))
      .toBe(`["***","***","${uuid}","2026-12-04T10:00:00.000Z",30,"***"]`);
  });
  it('shortens long arrays and strings', () => {
    const r = redact({ ids: Array.from({ length: 25 }, (_, i) => i), text: 'x'.repeat(400) }) as { ids: unknown[]; text: string };
    expect(r.ids).toHaveLength(21);
    expect(r.text.startsWith('x'.repeat(300))).toBe(true);
  });
});
