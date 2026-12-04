import {
  DocumentRequirement, DossierDocumentStatus, DossierEventType, DossierPhase, IntakeMonth, LeadSource, StudyLevel, Track,
} from '../../../shared/domain/constants/enums';
import { Paginated, PageQuery } from '../../../shared/application/paginated';
import { StatusDef } from '../domain/status-flow';

export const DOSSIER_REPOSITORY = Symbol('DOSSIER_REPOSITORY');

export interface PersonRef {
  id: string;
  fullName: string;
}
export interface StaffRef extends PersonRef {
  email: string;
  phone: string | null;
}

export type DossierTab = 'open' | 'need' | 'hold' | 'stale' | 'closed';
export const DOSSIER_TABS: readonly DossierTab[] = ['open', 'need', 'hold', 'stale', 'closed'];

export interface DossierFilter extends PageQuery {
  scopeAssigneeId?: string;
  tab?: DossierTab;
  phase?: DossierPhase;
  track?: Track;
  statusId?: string;
  assigneeId?: string;
  intakeYear?: number;
  intakeMonth?: IntakeMonth;
  keyword?: string;
  /** Open dossiers whose status has not changed since this time count as stale. */
  staleBefore: Date;
}

export interface DossierListItem {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  track: Track;
  studyLevel: StudyLevel;
  school: { id: string; name: string } | null;
  major: string | null;
  intakeYear: number | null;
  intakeMonth: IntakeMonth | null;
  statusId: string;
  needMore: boolean;
  onHold: boolean;
  paid: boolean;
  withdrawnAt: Date | null;
  closedAt: Date | null;
  assignee: PersonRef | null;
  previous: { id: string; code: string } | null;
  statusChangedAt: Date;
  createdAt: Date;
}

export interface DossierFileView {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  byStudent: boolean;
  uploadedBy: PersonRef | null;
  createdAt: Date;
}

export interface DossierDocumentView {
  id: string;
  documentType: { id: string; name: string; guide: string | null; formFileName: string | null };
  requirement: DocumentRequirement;
  status: DossierDocumentStatus;
  feedback: string | null;
  files: DossierFileView[];
  updatedAt: Date;
}

export interface DossierEventView {
  id: string;
  type: DossierEventType;
  fromStatusId: string | null;
  toStatusId: string | null;
  note: string | null;
  isInternal: boolean;
  meta: Record<string, unknown> | null;
  actor: PersonRef | null;
  byStudent: boolean;
  undoneAt: Date | null;
  createdAt: Date;
}

export interface DossierDetail extends DossierListItem {
  email: string | null;
  source: LeadSource | null;
  leadId: string | null;
  student: { id: string; email: string; fullName: string } | null;
  assigneeContact: StaffRef | null;
  next: { id: string; code: string } | null;
  withdrawnReason: string | null;
  uploadConsentedAt: Date | null;
  version: number;
  updatedAt: Date;
  documents: DossierDocumentView[];
  events: DossierEventView[];
}

/** The fields a status change / flag / email needs, read FOR UPDATE inside the transaction. */
export interface DossierCore {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  email: string | null;
  track: Track;
  studyLevel: StudyLevel;
  statusId: string;
  needMore: boolean;
  onHold: boolean;
  paid: boolean;
  closedAt: Date | null;
  withdrawnAt: Date | null;
  assigneeId: string | null;
  studentId: string | null;
  leadId: string | null;
  source: LeadSource | null;
  schoolId: string | null;
  schoolName: string | null;
  major: string | null;
  intakeYear: number | null;
  intakeMonth: IntakeMonth | null;
  previousDossierId: string | null;
  uploadConsentedAt: Date | null;
  version: number;
}

export interface NewDossier {
  code: string;
  leadId: string | null;
  studentId: string | null;
  fullName: string;
  phone: string;
  phoneNormalized: string;
  email: string | null;
  source: LeadSource | null;
  track: Track;
  studyLevel: StudyLevel;
  schoolId: string | null;
  major: string | null;
  intakeYear: number | null;
  intakeMonth: IntakeMonth | null;
  statusId: string;
  paid: boolean;
  assigneeId: string | null;
  previousDossierId: string | null;
  createdById: string;
}

export interface NewEvent {
  dossierId: string;
  actorId: string | null;
  byStudent?: boolean;
  type: DossierEventType;
  fromStatusId?: string | null;
  toStatusId?: string | null;
  note?: string | null;
  isInternal?: boolean;
  meta?: Record<string, unknown> | null;
}

export interface NewOutboxEmail {
  dossierId: string;
  eventId: bigint | null;
  toEmail: string;
  subject: string;
  body: string;
  sendAfter: Date;
}

export interface DossierSummary {
  tabs: Record<DossierTab, number>;
  phases: Partial<Record<DossierPhase, number>>;
}

export interface LeadForConversion {
  id: string;
  fullName: string;
  phone: string;
  phoneNormalized: string;
  email: string | null;
  track: Track;
  studyLevel: StudyLevel;
  source: LeadSource;
  status: string;
  assigneeId: string | null;
  userId: string | null;
}

export interface DossierRepository {
  statuses(): Promise<StatusDef[]>;
  nextCode(year: number): Promise<number>;

  list(filter: DossierFilter): Promise<Paginated<DossierListItem>>;
  iterate(filter: Omit<DossierFilter, 'page' | 'pageSize'>, max: number): AsyncIterable<DossierListItem>;
  summary(filter: Omit<DossierFilter, 'page' | 'pageSize' | 'phase'>, statusPhase: Map<string, DossierPhase>): Promise<DossierSummary>;
  findDetail(id: string): Promise<DossierDetail | null>;
  /** Locks the row (SELECT … FOR UPDATE) for the rest of the transaction. */
  lockCore(id: string): Promise<DossierCore | null>;
  create(d: NewDossier): Promise<string>;
  update(id: string, version: number, data: Partial<Omit<DossierCore, 'id' | 'version' | 'schoolName'>> & { statusChangedAt?: Date; withdrawnReason?: string | null; phoneNormalized?: string }): Promise<boolean>;
  addEvent(e: NewEvent, at: Date): Promise<bigint>;
  findEvent(id: bigint): Promise<(DossierEventView & { dossierId: string; actorId: string | null; meta: Record<string, unknown> | null }) | null>;
  latestStatusEvent(dossierId: string): Promise<{ id: bigint; actorId: string | null; createdAt: Date; undoneAt: Date | null } | null>;
  markEventUndone(id: bigint, at: Date): Promise<void>;
  queueEmail(e: NewOutboxEmail): Promise<void>;
  cancelPendingEmails(eventId: bigint): Promise<number>;

  findLeadForConversion(leadId: string): Promise<LeadForConversion | null>;
  markLeadConverted(leadId: string, actorId: string, at: Date): Promise<void>;
  /** Auto link: a student account whose (verified) email matches. */
  findStudentByEmail(email: string): Promise<{ id: string } | null>;
  /** Suggestion for staff: a student account with the same phone or email that is not linked yet. */
  findLinkSuggestion(email: string | null, phoneNormalized: string, phone: string): Promise<{ id: string; email: string; fullName: string } | null>;
  isStudent(profileId: string): Promise<boolean>;
  isStaff(profileId: string): Promise<boolean>;
  staffContact(profileId: string | null): Promise<StaffRef | null>;

  /** Copies the requirement rules of track × level into the dossier. */
  snapshotDocuments(dossierId: string, track: Track, level: StudyLevel): Promise<number>;
  countRequirements(track: Track, level: StudyLevel): Promise<number>;
  /** Copies APPROVED documents (with their files) from one dossier to another. */
  copyApprovedDocuments(fromId: string, toId: string): Promise<number>;
  findDocument(dossierId: string, documentId: string): Promise<{ id: string; status: DossierDocumentStatus; name: string } | null>;
  addDocument(dossierId: string, documentTypeId: string, requirement: DocumentRequirement): Promise<string>;
  documentTypeExists(id: string): Promise<{ name: string } | null>;
  setDocumentStatus(documentId: string, status: DossierDocumentStatus, feedback: string | null, at: Date): Promise<void>;
  addFile(f: { documentId: string; storagePath: string; fileName: string; mimeType: string; sizeBytes: number; uploadedById: string; byStudent: boolean }, at: Date): Promise<string>;
  findFile(dossierId: string, fileId: string): Promise<{ id: string; storagePath: string; fileName: string; byStudent: boolean } | null>;
  logFileAccess(fileId: string, actorId: string, at: Date): Promise<void>;
  documentsNeedingFix(dossierId: string): Promise<string[]>;
  emailTemplate(key: string): Promise<{ enabled: boolean; subject: string; body: string } | null>;
}
