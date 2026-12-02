import type { Locale } from '@/shared/config/i18n';
import type { Track, UserRole } from '@/shared/constants/enums';

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  profileType: Track | null;
  preferredLocale: Locale;
  isLocked: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface UpdateProfileInput {
  fullName?: string;
  phone?: string | null;
  profileType?: Track;
  preferredLocale?: Locale;
}
