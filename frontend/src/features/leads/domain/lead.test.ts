import { describe, expect, it } from 'vitest';
import { deriveVisaType, leadFormSchema, normalizePhone, PHONE_PATTERN } from './lead';

describe('lead domain', () => {
  it('derives the visa from the study level', () => {
    expect(deriveVisaType('LANGUAGE')).toBe('D4');
    expect(['COLLEGE', 'BACHELOR', 'MASTER', 'DOCTOR'].map((l) => deriveVisaType(l as never))).toEqual(['D2', 'D2', 'D2', 'D2']);
  });
  it('accepts VN and KR phone formats', () => {
    for (const p of ['0912 345 678', '+84912345678', '+82 10 1234 5678']) expect(PHONE_PATTERN.test(normalizePhone(p))).toBe(true);
    for (const p of ['12345', '0912', '+1 555 123 4567']) expect(PHONE_PATTERN.test(normalizePhone(p))).toBe(false);
  });
  it('requires consent every time', () => {
    const base = { fullName: 'Nguyễn Văn A', phone: '0912345678', track: 'STUDY_FROM_VN', studyLevel: 'LANGUAGE', visaType: 'D4' } as const;
    expect(leadFormSchema.safeParse({ ...base, consent: false }).success).toBe(false);
    expect(leadFormSchema.safeParse({ ...base, consent: true }).success).toBe(true);
  });
});
