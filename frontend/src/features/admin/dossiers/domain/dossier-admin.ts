import type {
  DocumentRequirement, DossierDocumentStatus, DossierEventType, DossierPhase, DossierStatusKind, IntakeMonth, LeadSource, StudyLevel, Track,
} from '@/shared/constants/enums';
import { DOSSIER_PHASES } from '@/shared/constants/enums';

export interface PersonRef { id: string; fullName: string }

/** One configurable status (GET /admin/dossier-statuses). */
export interface DossierStatus {
  id: string;
  name: string;
  phase: DossierPhase;
  sortOrder: number;
  forVn: boolean;
  forKr: boolean;
  requiresCall: boolean;
  emailEnabled: boolean;
  emailSubject: string;
  emailBody: string;
  kind: DossierStatusKind;
  branchGroup: string | null;
  marksPaid: boolean;
  isSetback: boolean;
  isHidden: boolean;
  /** Cẩm nang article shown to the student at this step. */
  guidePostId: string | null;
  usedCount: number;
}

export type DossierTab = 'open' | 'need' | 'hold' | 'stale' | 'closed';
export const DOSSIER_TABS: readonly DossierTab[] = ['open', 'need', 'hold', 'stale', 'closed'];
export const DOSSIER_FILTER_KEYS = ['tab', 'phase', 'keyword', 'track', 'statusId', 'assigneeId', 'intakeYear', 'intakeMonth'] as const;
export interface DossierSummary { tabs: Record<DossierTab, number>; phases: Partial<Record<DossierPhase, number>> }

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
  withdrawnAt: string | null;
  closedAt: string | null;
  assignee: PersonRef | null;
  previous: { id: string; code: string } | null;
  statusChangedAt: string;
  createdAt: string;
}

export interface DossierFile { id: string; fileName: string; mimeType: string; sizeBytes: number; byStudent: boolean; uploadedBy: PersonRef | null; createdAt: string }
export interface DossierDocument {
  id: string;
  documentType: { id: string; name: string; guide: string | null; formFileName: string | null };
  requirement: DocumentRequirement;
  status: DossierDocumentStatus;
  feedback: string | null;
  files: DossierFile[];
  updatedAt: string;
}
export interface DossierEvent {
  id: string;
  type: DossierEventType;
  fromStatusId: string | null;
  toStatusId: string | null;
  note: string | null;
  isInternal: boolean;
  meta: Record<string, unknown> | null;
  actor: PersonRef | null;
  byStudent: boolean;
  undoneAt: string | null;
  createdAt: string;
}
export interface DossierDetail extends DossierListItem {
  email: string | null;
  source: LeadSource | null;
  leadId: string | null;
  student: { id: string; email: string; fullName: string } | null;
  assigneeContact: { id: string; fullName: string; email: string; phone: string | null } | null;
  next: { id: string; code: string } | null;
  withdrawnReason: string | null;
  uploadConsentedAt: string | null;
  version: number;
  updatedAt: string;
  documents: DossierDocument[];
  events: DossierEvent[];
  linkSuggestion: { id: string; email: string; fullName: string } | null;
  undo: { eventId: string; until: string } | null;
}

export const isClosed = (d: Pick<DossierListItem, 'closedAt'>) => d.closedAt !== null;
export const usesTrack = (s: Pick<DossierStatus, 'forVn' | 'forKr'>, track: Track) => (track === 'STUDY_FROM_VN' ? s.forVn : s.forKr);

/** Visible statuses of a track, in order (same rule as the backend). */
export function trackStatuses<T extends DossierStatus>(all: readonly T[], track: Track): T[] {
  return all.filter((s) => !s.isHidden && usesTrack(s, track)).sort((a, b) => a.sortOrder - b.sortOrder);
}

/** A branch member that is not the first of its group (e.g. "Bị từ chối") is off the main path. */
function isOffPath(s: DossierStatus, list: readonly DossierStatus[]): boolean {
  return !!s.branchGroup && list.find((x) => x.branchGroup === s.branchGroup)?.id !== s.id;
}

function positionOf(list: readonly DossierStatus[], current: DossierStatus): number {
  const i = list.findIndex((s) => s.id === current.id);
  if (i >= 0) return i;
  const after = list.findIndex((s) => s.sortOrder > current.sortOrder);
  return (after < 0 ? list.length : after) - 0.5;
}

/** Default "next step": skips the other members of the current branch, failed ends and off-path branches. */
export function nextStatus<T extends DossierStatus>(list: readonly T[], current: DossierStatus): T | null {
  let i = Math.floor(positionOf(list, current)) + 1;
  while (list[i] && ((current.branchGroup && list[i].branchGroup === current.branchGroup) || list[i].kind === 'FAIL_END' || isOffPath(list[i], list))) i++;
  return list[i] ?? null;
}

export const isBackward = (list: readonly DossierStatus[], from: DossierStatus, to: DossierStatus) => positionOf(list, to) < positionOf(list, from);

/** Main path used by the mini progress bar (no alternative branches, no failed end). */
export function progressOf(all: readonly DossierStatus[], track: Track, statusId: string): { index: number; total: number } {
  const list = trackStatuses(all, track);
  const main = list.filter((s) => !isOffPath(s, list) && s.kind !== 'FAIL_END');
  const cur = all.find((s) => s.id === statusId);
  if (!cur) return { index: 0, total: main.length };
  const i = main.findIndex((s) => s.id === cur.id);
  return { index: i >= 0 ? i : main.filter((s) => s.sortOrder < cur.sortOrder).length, total: main.length };
}

export type StepState = 'done' | 'cur' | 'skip' | '';

/**
 * Row state of the "Tiến độ trạng thái" list. Steps before the current one are done, except alternative branches and
 * end statuses the dossier never reached (struck through). Siblings of the current branch are struck through too.
 */
export function stepStates(list: readonly DossierStatus[], currentId: string, reached: ReadonlySet<string>): Map<string, StepState> {
  const cur = list.find((s) => s.id === currentId);
  const curPos = cur ? positionOf(list, cur) : -1;
  const out = new Map<string, StepState>();
  list.forEach((s, i) => {
    if (s.id === currentId) return out.set(s.id, 'cur');
    if (cur?.branchGroup && s.branchGroup === cur.branchGroup) return out.set(s.id, 'skip');
    if (i < curPos) {
      const optional = !!s.branchGroup || s.kind !== 'NORMAL';
      return out.set(s.id, optional && !reached.has(s.id) ? 'skip' : 'done');
    }
    out.set(s.id, '');
  });
  return out;
}

/** Statuses the dossier really went through (from history; undone moves excluded). */
export const reachedStatuses = (events: readonly DossierEvent[]) =>
  new Set(events.filter((e) => (e.type === 'STATUS_CHANGE' || e.type === 'CREATED') && !e.undoneAt && e.toStatusId).map((e) => e.toStatusId as string));

export const phasesOf = (list: readonly DossierStatus[]) => DOSSIER_PHASES.filter((p) => list.some((s) => s.phase === p));

/** Badge tone for a status: green for success ends and "good" branch members, red for failed ends / setbacks. */
export function statusTone(s: DossierStatus | undefined, withdrawn: boolean): string {
  if (withdrawn || !s) return '';
  if (s.kind === 'SUCCESS_END') return 'b-ok';
  if (s.kind === 'FAIL_END' || s.isSetback) return 'b-danger';
  if (s.branchGroup) return 'b-ok';
  return 'b-brand';
}

const MONTH_NUM: Record<IntakeMonth, string> = { MARCH: '03', JUNE: '06', SEPTEMBER: '09', DECEMBER: '12' };
/** "03/2027", "2027" or "". */
export const formatIntake = (year: number | null, month: IntakeMonth | null) => (year && month ? `${MONTH_NUM[month]}/${year}` : year ? String(year) : '');

export const EMAIL_VARIABLES = ['ten_hoc_vien', 'ma_ho_so', 'trang_thai', 'tu_van_vien', 'sdt_tu_van', 'truong', 'ky_nhap_hoc'] as const;
/** Same rule as the backend: known {variables} are replaced, unknown braces stay. */
export function renderTemplate(text: string, vars: Partial<Record<(typeof EMAIL_VARIABLES)[number], string>>): string {
  return text.replace(/\{([a-z_]+)\}/g, (m, k: string) => ((EMAIL_VARIABLES as readonly string[]).includes(k) ? (vars[k as keyof typeof vars] ?? '') : m));
}

export type EventGroup = 'st' | 'call' | 'mail' | 'flag' | 'as' | 'int';
/** History filter group of an event (NOTE / EDITED are internal and only show under "Ghi chú nội bộ" / nowhere). */
export function eventGroup(e: Pick<DossierEvent, 'type'>): EventGroup {
  switch (e.type) {
    case 'CREATED': case 'STATUS_CHANGE': case 'RELINKED': case 'WITHDRAWN': return 'st';
    case 'CALL': return 'call';
    case 'EMAIL': return 'mail';
    case 'FLAG': case 'DOCUMENT': return 'flag';
    case 'REASSIGNED': return 'as';
    default: return 'int';
  }
}

/** Documents still waiting on the student (missing or to fix). */
export const openDocuments = (docs: readonly DossierDocument[]) => docs.filter((d) => d.status === 'MISSING' || d.status === 'NEEDS_FIX').length;

/** Document library row (GET /admin/document-library/types). */
export interface DocumentTypeRow {
  id: string;
  name: string;
  guide: string | null;
  formFileName: string | null;
  hasForm: boolean;
  sortOrder: number;
  isActive: boolean;
  usedInSets: number;
  usedInDossiers: number;
}

export const DOC_STATUS_TONE: Record<DossierDocumentStatus, string> = { MISSING: '', SUBMITTED: 'b-warn', NEEDS_FIX: 'b-danger', APPROVED: 'b-ok' };
