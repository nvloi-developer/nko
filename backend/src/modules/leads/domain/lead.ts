import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { LeadStatus, StudyLevel, VisaType } from '../../../shared/domain/constants/enums';
import { ValidationError } from '../../../shared/domain/domain-error';
import { DEFAULT_PHONE_COUNTRY, LEAD_MERGE_WINDOW_DAYS } from '../../../shared/domain/constants/lead';
import { LEAD_NEW_FLAG_HOURS } from '../../../shared/domain/constants/limits';

/** Language course → D-4, every degree level → D-2 (form pre-fills, user may override). */
export function visaFromStudyLevel(level: StudyLevel): VisaType {
  return level === 'LANGUAGE' ? 'D4' : 'D2';
}

/** E.164 normalisation (VN by default, accepts +82 Korean numbers). The merge key for leads. */
export function normalizePhone(raw: string): string {
  const parsed = parsePhoneNumberFromString(raw.trim(), DEFAULT_PHONE_COUNTRY);
  if (!parsed || !parsed.isValid()) throw new ValidationError('Invalid phone number', { field: 'phone' });
  return parsed.number;
}

/** Statuses staff pick on the Leads screen. Moves between them are free; CONVERTED is set by "Tạo hồ sơ" only. */
export const MANUAL_LEAD_STATUSES: readonly LeadStatus[] = ['NEW', 'CONTACTING', 'CONSULTED', 'CONSIDERING', 'NURTURE', 'LOST'];
/** Statuses that are still "being worked" (merge target, overdue flag, handover). */
export const OPEN_LEAD_STATUSES: readonly LeadStatus[] = ['NEW', 'CONTACTING', 'CONSULTED', 'CONSIDERING', 'NURTURE'];

export interface LeadStatusChange {
  to: LeadStatus;
  nextContactAt?: Date | null;
  lostReason?: string | null;
}

/**
 * Rules per target status: CONSIDERING needs a follow-up date, NURTURE a reminder date, LOST a reason.
 * Returns the columns to write.
 */
export function resolveLeadStatusChange(change: LeadStatusChange): { status: LeadStatus; nextContactAt?: Date | null; lostReason: string | null } {
  if (!MANUAL_LEAD_STATUSES.includes(change.to)) {
    throw new ValidationError('Use "Tạo hồ sơ" to convert a lead', { field: 'status' });
  }
  if ((change.to === 'CONSIDERING' || change.to === 'NURTURE') && !change.nextContactAt) {
    throw new ValidationError('A follow-up date is required for this status', { field: 'nextContactAt' });
  }
  const reason = change.lostReason?.trim() || null;
  if (change.to === 'LOST' && !reason) throw new ValidationError('A reason is required', { field: 'lostReason' });
  return {
    status: change.to,
    ...(change.nextContactAt !== undefined ? { nextContactAt: change.nextContactAt } : {}),
    lostReason: change.to === 'LOST' ? reason : null,
  };
}

/** LeadMergePolicy: same phone, last interest within 7 days, lead still open → merge. */
export function shouldMergeInto(
  candidate: { status: LeadStatus; lastInterestAt: Date } | null,
  now: Date,
): boolean {
  if (!candidate) return false;
  if (!OPEN_LEAD_STATUSES.includes(candidate.status)) return false;
  const ageMs = now.getTime() - candidate.lastInterestAt.getTime();
  return ageMs <= LEAD_MERGE_WINDOW_DAYS * 24 * 60 * 60 * 1000;
}

export type LeadFlag = 'LATE' | 'OVERDUE';

/** Red flags on the list: still "Mới" after 24h, or the follow-up date has passed. `today` = start of today (VN). */
export function leadFlags(l: { status: LeadStatus; createdAt: Date; nextContactAt: Date | null }, now: Date, today: Date): LeadFlag[] {
  const flags: LeadFlag[] = [];
  if (l.status === 'NEW' && now.getTime() - l.createdAt.getTime() > LEAD_NEW_FLAG_HOURS * 3600_000) flags.push('LATE');
  if (l.nextContactAt && OPEN_LEAD_STATUSES.includes(l.status) && l.nextContactAt.getTime() < today.getTime()) flags.push('OVERDUE');
  return flags;
}
