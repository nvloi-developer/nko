import { LeadSource, LeadStatus, Locale, StudyLevel, Track, VisaType } from '../../../shared/domain/constants/enums';
import { Paginated, PageQuery } from '../../../shared/application/paginated';

export const LEAD_REPOSITORY = Symbol('LEAD_REPOSITORY');

export interface LeadContact {
  fullName: string;
  phone: string;
  phoneNormalized: string;
  track: Track;
  studyLevel: StudyLevel;
  visaType: VisaType;
  locale: Locale;
}

export interface NewInterest {
  source: LeadSource;
  servicePackageId: string | null;
  schoolId: string | null;
  locale: Locale;
}

export interface LeadFilter extends PageQuery {
  status?: LeadStatus;
  track?: Track;
  source?: LeadSource;
  from?: Date;
  to?: Date;
  keyword?: string;
}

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
  latestInterest: { source: LeadSource; packageName: string | null; schoolName: string | null; createdAt: Date } | null;
  createdAt: Date;
  lastInterestAt: Date;
}

export interface LeadDetail extends LeadListItem {
  locale: Locale;
  internalNote: string | null;
  consentedAt: Date;
  userId: string | null;
  updatedAt: Date;
  interests: { id: string; source: LeadSource; locale: Locale; packageName: string | null; schoolName: string | null; schoolSlug: string | null; createdAt: Date }[];
}

export interface LeadRepository {
  /** pg_advisory_xact_lock on the phone → two concurrent submits cannot create two leads. */
  lockPhone(phoneNormalized: string): Promise<void>;
  findLatestByPhone(phoneNormalized: string): Promise<{ id: string; status: LeadStatus; lastInterestAt: Date } | null>;
  create(contact: LeadContact, source: LeadSource, consentedAt: Date, userId: string | null, at: Date): Promise<string>;
  mergeContact(id: string, contact: LeadContact, consentedAt: Date, userId: string | null, at: Date): Promise<void>;
  addInterests(leadId: string, interests: NewInterest[], at: Date): Promise<void>;
  /** Returns ids that do not exist / are not published (to reject bad references). */
  findInvalidTargets(servicePackageId: string | null, schoolIds: string[]): Promise<string[]>;

  list(filter: LeadFilter): Promise<Paginated<LeadListItem>>;
  iterate(filter: Omit<LeadFilter, 'page' | 'pageSize'>, max: number): AsyncIterable<LeadListItem>;
  findById(id: string): Promise<LeadDetail | null>;
  /** Optimistic lock: updates only if status is still `from`. Returns false when someone changed it first. */
  updateStatus(id: string, from: LeadStatus, to: LeadStatus): Promise<boolean>;
  updateNote(id: string, note: string | null): Promise<void>;
}
