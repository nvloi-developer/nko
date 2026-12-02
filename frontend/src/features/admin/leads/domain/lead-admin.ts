import type { Locale } from '@/shared/config/i18n';
import type { LeadSource, LeadStatus, StudyLevel, Track, VisaType } from '@/shared/constants/enums';

export interface LeadInterest { source: LeadSource; packageName: string | null; schoolName: string | null; createdAt: string }
export interface LeadListItem {
  id: string;
  fullName: string;
  phone: string;
  track: Track;
  studyLevel: StudyLevel;
  visaType: VisaType;
  source: LeadSource;
  status: LeadStatus;
  interestCount: number;
  latestInterest: LeadInterest | null;
  createdAt: string;
  lastInterestAt: string;
}
export interface LeadDetail extends LeadListItem {
  locale: Locale;
  internalNote: string | null;
  consentedAt: string;
  userId: string | null;
  updatedAt: string;
  interests: (LeadInterest & { id: string; locale: Locale; schoolSlug: string | null })[];
  allowedNextStatuses: LeadStatus[];
}

export const LEAD_FILTER_KEYS = ['keyword', 'status', 'track', 'source', 'from', 'to'] as const;

/** Stepper: NEW → CONTACTED → CONVERTED, or → CLOSED as the last step when closed. */
export function leadSteps(status: LeadStatus): { steps: LeadStatus[]; current: number } {
  const steps: LeadStatus[] = ['NEW', 'CONTACTED', status === 'CLOSED' ? 'CLOSED' : 'CONVERTED'];
  return { steps, current: steps.indexOf(status) };
}

/** "Yonsei" / "Gói Trọn gói" / null → general consultation (label decided by the UI). */
export const interestLabel = (i: Pick<LeadInterest, 'packageName' | 'schoolName'> | null): string | null => i?.schoolName ?? i?.packageName ?? null;

export const visaLabel = (v: VisaType) => (v === 'D4' ? 'D-4' : 'D-2');
