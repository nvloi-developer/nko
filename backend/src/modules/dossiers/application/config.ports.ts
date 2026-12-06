import {
  DocumentRequirement, DossierPhase, DossierStatusKind, IntakeMonth, StudyLevel, Track,
} from '../../../shared/domain/constants/enums';
import { StatusDef } from '../domain/status-flow';

// Ports for the configuration screens, the dashboard, the team tools and the student pages.
// Implemented with Prisma in ../infrastructure; the use cases keep the rules (who may, what is valid, audit).

export const STATUS_CONFIG_STORE = Symbol('STATUS_CONFIG_STORE');
export interface StatusWrite {
  name?: string;
  phase?: DossierPhase;
  forVn?: boolean;
  forKr?: boolean;
  requiresCall?: boolean;
  emailEnabled?: boolean;
  emailSubject?: string;
  emailBody?: string;
  kind?: DossierStatusKind;
  isHidden?: boolean;
  guidePostId?: string | null;
}
export interface EmailTemplateRow {
  key: string;
  name: string;
  enabled: boolean;
  subject: string;
  body: string;
}
export interface StatusConfigStore {
  all(): Promise<StatusDef[]>;
  usage(): Promise<Map<string, number>>;
  find(id: string): Promise<StatusDef | null>;
  /** Inserts before the first end status (or at the bottom) and returns the id. */
  insertBeforeEnds(data: Required<Pick<StatusWrite, 'name' | 'phase' | 'forVn' | 'forKr' | 'requiresCall' | 'emailEnabled' | 'emailSubject' | 'emailBody' | 'kind'>>): Promise<string>;
  update(id: string, data: StatusWrite): Promise<void>;
  setOrder(ids: string[]): Promise<void>;
  countOpenInTrack(statusId: string, track: Track): Promise<number>;
  /** Current dossiers + history rows that reference the status. */
  everUsed(statusId: string): Promise<number>;
  delete(id: string): Promise<void>;
  /** True when the id is a Cẩm nang post that is not deleted. */
  postExists(id: string): Promise<boolean>;
  templates(): Promise<EmailTemplateRow[]>;
  findTemplate(key: string): Promise<EmailTemplateRow | null>;
  updateTemplate(key: string, data: Partial<Pick<EmailTemplateRow, 'enabled' | 'subject' | 'body'>>): Promise<void>;
}

export const LIBRARY_STORE = Symbol('LIBRARY_STORE');
export interface DocumentTypeRow {
  id: string;
  name: string;
  guide: string | null;
  formFileName: string | null;
  formFilePath: string | null;
  sortOrder: number;
  isActive: boolean;
  usedInSets: number;
  usedInDossiers: number;
}
export interface RequirementRule {
  track: Track;
  studyLevel: StudyLevel;
  documentTypeId: string;
  requirement: DocumentRequirement;
}
export interface LibraryStore {
  listTypes(includeInactive: boolean): Promise<DocumentTypeRow[]>;
  findType(id: string): Promise<DocumentTypeRow | null>;
  createType(name: string, guide: string | null): Promise<string>;
  updateType(id: string, data: { name?: string; guide?: string | null; isActive?: boolean; formFilePath?: string | null; formFileName?: string | null }): Promise<void>;
  countTypes(ids: string[]): Promise<number>;
  matrix(): Promise<RequirementRule[]>;
  replaceMatrix(rules: RequirementRule[]): Promise<void>;
}

export const SALES_DASHBOARD_QUERY = Symbol('SALES_DASHBOARD_QUERY');
export interface SalesDashboard {
  from: Date;
  kpis: {
    unassignedLeads: number; lateLeads: number; leadsInRange: number; convertedInRange: number; conversionRate: number | null;
    openDossiers: number; needMore: number; onHold: number; staleDossiers: number;
    success: number; fail: number; withdrawn: number; successRate: number | null;
  };
  funnel: { status: string; count: number }[];
  phases: Record<DossierPhase, number>;
  consultants: { id: string; fullName: string; openLeads: number; openDossiers: number; overdue: number; avgFirstResponseHours: number | null; accepted: number; withResult: number }[];
  staleList: { id: string; code: string; fullName: string; statusId: string; needMore: boolean; onHold: boolean; statusChangedAt: Date; assignee: { id: string; fullName: string } | null }[];
}
export interface SalesDashboardQuery {
  get(from: Date, now: Date): Promise<SalesDashboard>;
}

export const TEAM_STORE = Symbol('TEAM_STORE');
export interface TeamStore {
  staff(): Promise<{ id: string; fullName: string; email: string; role: string }[]>;
  schools(): Promise<{ id: string; name: string }[]>;
  isActiveStaff(id: string): Promise<boolean>;
  openWork(assigneeId: string): Promise<{ leadIds: string[]; dossierIds: string[] }>;
  /** Reassigns and writes one history row per lead / dossier. */
  moveWork(work: { leadIds: string[]; dossierIds: string[] }, fromId: string, toId: string, actorId: string, at: Date): Promise<void>;
}

export const STUDENT_DOSSIER_STORE = Symbol('STUDENT_DOSSIER_STORE');
export interface StudentDossierView {
  id: string; code: string; track: Track; studyLevel: StudyLevel; statusId: string; schoolName: string | null; major: string | null;
  intakeYear: number | null; intakeMonth: IntakeMonth | null; needMore: boolean; onHold: boolean; closedAt: Date | null; withdrawnAt: Date | null;
  uploadConsentedAt: Date | null; consultant: { fullName: string; phone: string | null } | null;
  /** Guide post of the current status, only when published; titles per locale it is translated into. */
  guidePost: { slug: string; titles: Partial<Record<'vi' | 'ko' | 'en', string>> } | null;
  events: { id: string; type: string; fromStatusId: string | null; toStatusId: string | null; note: string | null; isInternal: boolean; meta: unknown; createdAt: Date }[];
  documents: { id: string; documentTypeId: string; name: string; guide: string | null; hasForm: boolean; requirement: DocumentRequirement; status: string; feedback: string | null; files: { id: string; fileName: string; createdAt: Date; byStudent: boolean }[] }[];
}
export interface StudentDossierStore {
  /** Links unlinked dossiers carrying this email to the student; returns how many. */
  autoLink(studentId: string, email: string, at: Date): Promise<number>;
  list(studentId: string): Promise<{ id: string; code: string; track: Track; studyLevel: StudyLevel; closedAt: Date | null; withdrawnAt: Date | null; statusName: string; createdAt: Date }[]>;
  own(id: string, studentId: string): Promise<{ id: string; closedAt: Date | null; uploadConsentedAt: Date | null } | null>;
  view(id: string): Promise<StudentDossierView>;
  setConsent(id: string, at: Date): Promise<void>;
  bumpVersion(id: string): Promise<void>;
  formOf(dossierId: string, documentId: string): Promise<{ path: string; fileName: string | null } | null>;
}
