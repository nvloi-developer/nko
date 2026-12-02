import { describe, expect, it } from 'vitest';
import { initials, profileFormSchema, toUpdateInput } from './profile-form';

describe('profile form', () => {
  const base = { fullName: 'Trần Minh Anh', phone: '', profileType: 'STUDY_FROM_VN' as const, preferredLocale: 'vi' as const };
  it('allows an empty phone and normalises a filled one', () => {
    expect(profileFormSchema.safeParse(base).success).toBe(true);
    expect(toUpdateInput({ ...base, phone: '' }).phone).toBeNull();
    expect(toUpdateInput({ ...base, phone: '0912 345 678' }).phone).toBe('0912345678');
  });
  it('rejects a bad phone and a short name', () => {
    const r = profileFormSchema.safeParse({ ...base, phone: '123', fullName: 'A' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.map((i) => i.message).sort()).toEqual(['account.phoneInvalid', 'auth.nameInvalid']);
  });
  it('builds initials from the last two words', () => {
    expect(initials('Trần Minh Anh')).toBe('MA');
    expect(initials('anh')).toBe('A');
    expect(initials('  ')).toBe('?');
  });
});
