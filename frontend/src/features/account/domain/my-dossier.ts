import type { DocumentRequirement, DossierDocumentStatus, DossierPhase, DossierStatusKind, IntakeMonth, StudyLevel, Track } from '@/shared/constants/enums';
import { DOSSIER_PHASES } from '@/shared/constants/enums';

export interface MyDossierListItem { id: string; code: string; track: Track; studyLevel: StudyLevel; closedAt: string | null; withdrawnAt: string | null; statusName: string; createdAt: string }
export interface MyStep { id: string; name: string; phase: DossierPhase; kind: DossierStatusKind; branchGroup: string | null; isSetback: boolean }
export interface MyDocument {
  id: string; documentTypeId: string; name: string; guide: string | null; hasForm: boolean; requirement: DocumentRequirement; status: DossierDocumentStatus;
  feedback: string | null; files: { id: string; fileName: string; createdAt: string; byStudent: boolean }[];
}
export interface MyEvent { id: string; type: string; fromStatusId: string | null; toStatusId: string | null; note: string | null; meta: Record<string, unknown> | null; createdAt: string }
export interface MyDossier {
  id: string; code: string; track: Track; studyLevel: StudyLevel; schoolName: string | null; major: string | null; intakeYear: number | null; intakeMonth: IntakeMonth | null;
  needMore: boolean; onHold: boolean; closedAt: string | null; withdrawnAt: string | null; uploadConsentedAt: string | null;
  consultant: { fullName: string; phone: string | null } | null;
  status: { id: string; name: string; phase: DossierPhase; kind: DossierStatusKind } | null;
  /** Cẩm nang article set on the current status (only when published); titles per language, no fallback. */
  guidePost: { slug: string; titles: Partial<Record<'vi' | 'ko' | 'en', string>> } | null;
  steps: MyStep[]; events: MyEvent[]; documents: MyDocument[];
}

/** Open dossier first (newest), then closed ones. */
export const defaultDossier = (list: readonly MyDossierListItem[]) => list.find((d) => !d.closedAt) ?? list[0] ?? null;

/** A branch member that is not the first of its group (e.g. "Bị từ chối") is off the main path. */
const offPath = (s: MyStep, steps: readonly MyStep[]) => !!s.branchGroup && steps.find((x) => x.branchGroup === s.branchGroup)?.id !== s.id;

/**
 * Steps the student sees: the main path (no failed end, no alternative / setback branch) plus the current step.
 * Steps before the current one are done.
 */
export function studentSteps(steps: readonly MyStep[], currentId: string | undefined): { step: MyStep; state: 'done' | 'cur' | '' }[] {
  const visible = steps.filter((s) => s.id === currentId || (s.kind !== 'FAIL_END' && !s.isSetback && !offPath(s, steps)));
  const ci = visible.findIndex((s) => s.id === currentId);
  return visible.map((step, i) => ({ step, state: i === ci ? 'cur' : ci >= 0 && i < ci ? 'done' : '' }));
}

/** Phase bar: phases used by the track, with the current one marked. */
export function phaseBar(steps: readonly MyStep[], current: DossierPhase | undefined): { phase: DossierPhase; state: 'd' | 'c' | '' }[] {
  const phases = DOSSIER_PHASES.filter((p) => steps.some((s) => s.phase === p));
  const ci = current ? phases.indexOf(current) : -1;
  return phases.map((phase, i) => ({ phase, state: i < ci ? 'd' : i === ci ? 'c' : '' }));
}

const MONTH_NUM: Record<IntakeMonth, string> = { MARCH: '03', JUNE: '06', SEPTEMBER: '09', DECEMBER: '12' };
export const intakeLabel = (year: number | null, month: IntakeMonth | null) => (year && month ? `${MONTH_NUM[month]}/${year}` : year ? String(year) : '');
