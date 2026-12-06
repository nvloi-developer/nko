import { LeadActivityType, LeadSource, LeadStatus, Locale, StudyLevel, Track, VisaType } from '../../../shared/domain/constants/enums';
import { Paginated, PageQuery } from '../../../shared/application/paginated';
import { LeadFlag } from '../domain/lead';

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
  postId?: string | null;
  locale: Locale;
}

/** Tabs of the Leads screen. `all` = still being worked (not LOST unless the LOST chip is picked). */
export type LeadTab = 'all' | 'today' | 'late' | 'unassigned';
export const LEAD_TABS: readonly LeadTab[] = ['all', 'today', 'late', 'unassigned'];
/** "WEBSITE" groups the four web form sources. */
export type LeadSourceFilter = LeadSource | 'WEBSITE';

export interface LeadFilter extends PageQuery {
  /** Set for admins: only rows assigned to them. */
  scopeAssigneeId?: string;
  tab?: LeadTab;
  status?: LeadStatus;
  track?: Track;
  source?: LeadSourceFilter;
  /** uuid, or "none" for unassigned. */
  assigneeId?: string;
  from?: Date;
  to?: Date;
  keyword?: string;
  /** Needed by the today / late tabs and flags. */
  now: Date;
  today: Date;
}

export interface PersonRef {
  id: string;
  fullName: string;
}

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
  nextContactAt: Date | null;
  flags: LeadFlag[];
  interestCount: number;
  latestInterest: { source: LeadSource; packageName: string | null; schoolName: string | null; createdAt: Date } | null;
  createdAt: Date;
  lastInterestAt: Date;
}

export interface LeadActivityView {
  id: string;
  type: LeadActivityType;
  fromStatus: LeadStatus | null;
  toStatus: LeadStatus | null;
  note: string | null;
  actor: PersonRef | null;
  createdAt: Date;
}

export interface LeadDetail extends LeadListItem {
  locale: Locale;
  internalNote: string | null;
  consentedAt: Date | null;
  userId: string | null;
  hasAccount: boolean;
  createdBy: PersonRef | null;
  convertedAt: Date | null;
  dossier: { id: string; code: string } | null;
  updatedAt: Date;
  interests: { id: string; source: LeadSource; locale: Locale; packageName: string | null; schoolName: string | null; schoolSlug: string | null; postTitle: string | null; postSlug: string | null; createdAt: Date }[];
  activities: LeadActivityView[];
}

export interface LeadSummary {
  tabs: Record<LeadTab, number>;
  /** Counts per status inside the current tab (LOST counted across all). */
  statuses: Partial<Record<LeadStatus, number>>;
}

export interface ManualLeadInput {
  contact: LeadContact;
  email: string | null;
  source: LeadSource;
  note: string | null;
  assigneeId: string | null;
  createdById: string;
}

export interface LeadRepository {
  /** pg_advisory_xact_lock on the phone → two concurrent submits cannot create two leads. */
  lockPhone(phoneNormalized: string): Promise<void>;
  findLatestByPhone(phoneNormalized: string): Promise<{ id: string; status: LeadStatus; lastInterestAt: Date } | null>;
  create(contact: LeadContact, source: LeadSource, consentedAt: Date, userId: string | null, at: Date): Promise<string>;
  createManual(input: ManualLeadInput, at: Date): Promise<string>;
  mergeContact(id: string, contact: LeadContact, consentedAt: Date, userId: string | null, at: Date): Promise<void>;
  addInterests(leadId: string, interests: NewInterest[], at: Date): Promise<void>;
  /** Returns ids that do not exist / are not published (to reject bad references). */
  findInvalidTargets(servicePackageId: string | null, schoolIds: string[], postId?: string | null): Promise<string[]>;

  list(filter: LeadFilter): Promise<Paginated<LeadListItem>>;
  summary(filter: Omit<LeadFilter, 'page' | 'pageSize' | 'status'>): Promise<LeadSummary>;
  iterate(filter: Omit<LeadFilter, 'page' | 'pageSize'>, max: number): AsyncIterable<LeadListItem>;
  findById(id: string, now: Date, today: Date): Promise<LeadDetail | null>;
  /** Optimistic lock: updates only if status is still `from`. Returns false when someone changed it first. */
  updateStatus(id: string, from: LeadStatus, data: { status: LeadStatus; nextContactAt?: Date | null; lostReason: string | null }): Promise<boolean>;
  updateNote(id: string, note: string | null): Promise<void>;
  updateAssignee(id: string, assigneeId: string | null): Promise<void>;
  updateNextContact(id: string, at: Date | null): Promise<void>;
  addActivity(leadId: string, a: { actorId: string | null; type: LeadActivityType; fromStatus?: LeadStatus; toStatus?: LeadStatus; note?: string | null }, at: Date): Promise<void>;
  /** Active admin / super_admin profile? (assignment target) */
  isStaff(profileId: string): Promise<boolean>;
}
