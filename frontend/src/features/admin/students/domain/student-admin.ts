import type { Locale } from '@/shared/config/i18n';
import type { Track } from '@/shared/constants/enums';

export interface StudentListItem {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  profileType: Track | null;
  preferredLocale: Locale;
  isLocked: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  favoriteCount: number;
  leadCount: number;
}

export const STUDENT_FILTER_KEYS = ['keyword', 'profileType', 'isLocked'] as const;
export type StudentFilterParams = Record<(typeof STUDENT_FILTER_KEYS)[number], string>;
