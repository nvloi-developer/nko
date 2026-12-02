import { z } from 'zod';
import { TRACKS } from '@/shared/constants/enums';
import { PASSWORD_MIN_LENGTH } from '@/shared/constants/limits';

/** Validation rules (nko-auth §5): password ≥ 8 chars with letters and digits. Messages are i18n keys under auth.* */
export const passwordSchema = z.string().min(PASSWORD_MIN_LENGTH, 'pwInvalid').regex(/[A-Za-z]/, 'pwInvalid').regex(/\d/, 'pwInvalid');

export const loginSchema = z.object({
  email: z.string().trim().email('emailInvalid'),
  password: z.string().min(1, 'pwInvalid'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'nameInvalid').max(120),
  email: z.string().trim().email('emailInvalid'),
  password: passwordSchema,
  profileType: z.enum(TRACKS, { errorMap: () => ({ message: 'ptypeRequired' }) }),
  consent: z.literal(true, { errorMap: () => ({ message: 'consentRequired' }) }),
});
export type RegisterInput = z.infer<typeof registerSchema>;
