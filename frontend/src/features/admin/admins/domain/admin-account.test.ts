import { describe, expect, it } from 'vitest';
import { createAdminSchema, generateTempPassword } from './admin-account';

describe('admin account', () => {
  it('generates strong temporary passwords', () => {
    for (let i = 0; i < 20; i++) {
      const p = generateTempPassword();
      expect(p).toHaveLength(14);
      expect(createAdminSchema.shape.password.safeParse(p).success).toBe(true);
    }
  });
  it('validates the create form', () => {
    const r = createAdminSchema.safeParse({ fullName: 'A', email: 'x', phone: '', password: '123', role: 'admin' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.map((i) => i.message).sort()).toEqual(['errEmail', 'errFullName', 'errPassword']);
  });
});
