import { z } from 'zod';
import { LOCALES } from '@/shared/config/i18n';
import { TRACKS } from '@/shared/constants/enums';
import { isValidPhone, normalizePhone } from '@/shared/lib/phone';
import type { Profile, UpdateProfileInput } from './profile.types';

/** Account form (messages are keys: auth.nameInvalid, account.phoneInvalid). Phone optional. */
export const profileFormSchema = z.object({
  fullName: z.string().trim().min(2, 'auth.nameInvalid').max(120, 'auth.nameInvalid'),
  phone: z.string().trim().refine((v) => v === '' || isValidPhone(v), 'account.phoneInvalid'),
  profileType: z.enum(TRACKS),
  preferredLocale: z.enum(LOCALES),
});
export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const toFormValues = (p: Profile): ProfileFormValues => ({
  fullName: p.fullName ?? '',
  phone: p.phone ?? '',
  profileType: p.profileType ?? 'STUDY_FROM_VN',
  preferredLocale: p.preferredLocale,
});

export const toUpdateInput = (v: ProfileFormValues): UpdateProfileInput => ({
  fullName: v.fullName.trim(),
  phone: v.phone.trim() ? normalizePhone(v.phone.trim()) : null,
  profileType: v.profileType,
  preferredLocale: v.preferredLocale,
});

/** "Trần Minh Anh" → "MA" (Vietnamese names: the given name is last). */
export { initials } from '@/shared/lib/format';
