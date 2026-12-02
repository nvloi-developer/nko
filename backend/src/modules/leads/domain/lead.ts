import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { LeadStatus, StudyLevel, VisaType } from '../../../shared/domain/constants/enums';
import { DomainError, ValidationError } from '../../../shared/domain/domain-error';
import { DEFAULT_PHONE_COUNTRY, LEAD_MERGE_WINDOW_DAYS } from '../../../shared/domain/constants/lead';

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

const TRANSITIONS: Record<LeadStatus, readonly LeadStatus[]> = {
  NEW: ['CONTACTED', 'CLOSED'],
  CONTACTED: ['CONVERTED', 'CLOSED'],
  CONVERTED: [],
  CLOSED: [],
};

export class InvalidLeadTransitionError extends DomainError {
  constructor(from: LeadStatus, to: LeadStatus) {
    super('INVALID_LEAD_TRANSITION', 'UNPROCESSABLE', `Cannot change lead status ${from} → ${to}`);
  }
}

export function allowedNextStatuses(from: LeadStatus): readonly LeadStatus[] {
  return TRANSITIONS[from];
}

export function assertLeadTransition(from: LeadStatus, to: LeadStatus): void {
  if (!TRANSITIONS[from].includes(to)) throw new InvalidLeadTransitionError(from, to);
}

/** LeadMergePolicy (v0.6 b): same phone, last interest within 7 days, status NEW/CONTACTED → merge. */
export function shouldMergeInto(
  candidate: { status: LeadStatus; lastInterestAt: Date } | null,
  now: Date,
): boolean {
  if (!candidate) return false;
  if (candidate.status !== 'NEW' && candidate.status !== 'CONTACTED') return false;
  const ageMs = now.getTime() - candidate.lastInterestAt.getTime();
  return ageMs <= LEAD_MERGE_WINDOW_DAYS * 24 * 60 * 60 * 1000;
}
