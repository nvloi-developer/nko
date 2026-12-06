import type { Locale } from '@/shared/config/i18n';
import type { LeadActivityType, LeadSource, LeadStatus, StudyLevel, Track, VisaType } from '@/shared/constants/enums';
import { isWebSource } from '@/shared/constants/enums';
import { daysBetween } from '@/shared/lib/vn-date';

export interface PersonRef { id: string; fullName: string }
export type LeadFlag = 'LATE' | 'OVERDUE';
export interface LeadInterest { source: LeadSource; packageName: string | null; schoolName: string | null; postTitle?: string | null; createdAt: string }

export interface LeadListItem {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  track: Track;
  studyLevel: StudyLevel;
  visaType: VisaType;
  source: LeadSource;
  status: LeadStatus;
  lostReason: string | null;
  assignee: PersonRef | null;
  nextContactAt: string | null;
  flags: LeadFlag[];
  interestCount: number;
  latestInterest: LeadInterest | null;
  createdAt: string;
  lastInterestAt: string;
}

export interface LeadActivity {
  id: string;
  type: LeadActivityType;
  fromStatus: LeadStatus | null;
  toStatus: LeadStatus | null;
  note: string | null;
  actor: PersonRef | null;
  createdAt: string;
}

export interface LeadDetail extends LeadListItem {
  locale: Locale;
  internalNote: string | null;
  consentedAt: string | null;
  userId: string | null;
  hasAccount: boolean;
  createdBy: PersonRef | null;
  convertedAt: string | null;
  dossier: { id: string; code: string } | null;
  updatedAt: string;
  interests: (LeadInterest & { id: string; locale: Locale; schoolSlug: string | null })[];
  activities: LeadActivity[];
}

export type LeadTab = 'all' | 'today' | 'late' | 'unassigned';
export const LEAD_TABS: readonly LeadTab[] = ['all', 'today', 'late', 'unassigned'];
export interface LeadSummary { tabs: Record<LeadTab, number>; statuses: Partial<Record<LeadStatus, number>> }

export const LEAD_FILTER_KEYS = ['tab', 'status', 'keyword', 'source', 'assigneeId', 'track', 'from', 'to'] as const;

/** Statuses that need a date / a reason before saving. */
export const needsDate = (s: LeadStatus) => s === 'CONSIDERING' || s === 'NURTURE';
export const needsReason = (s: LeadStatus) => s === 'LOST';

/** Website form sources are shown as one "Website" source. */
export const sourceKey = (s: LeadSource): LeadSource | 'WEBSITE' => (isWebSource(s) ? 'WEBSITE' : s);

/** Due line under "Liên hệ tiếp": late (still Mới > 24h), overdue by N days, or today. */
export type DueInfo = { kind: 'late' } | { kind: 'overdue'; days: number } | { kind: 'today' } | null;
export function dueInfo(l: Pick<LeadListItem, 'flags' | 'nextContactAt'>, today: string): DueInfo {
  if (l.flags.includes('LATE')) return { kind: 'late' };
  if (l.nextContactAt && l.flags.includes('OVERDUE')) return { kind: 'overdue', days: Math.max(1, daysBetween(l.nextContactAt, today)) };
  if (l.nextContactAt && daysBetween(l.nextContactAt, today) === 0) return { kind: 'today' };
  return null;
}

/** "Yonsei" / "Gói Trọn gói" / null → general consultation (label decided by the UI). */
/** School, else package, else the Cẩm nang article the form was sent from (quoted). */
export const interestLabel = (i: Pick<LeadInterest, 'packageName' | 'schoolName' | 'postTitle'> | null): string | null =>
  i?.schoolName ?? i?.packageName ?? (i?.postTitle ? `“${i.postTitle}”` : null);
