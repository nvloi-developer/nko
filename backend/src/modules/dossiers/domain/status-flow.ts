import { DossierPhase, DossierStatusKind, Track } from '../../../shared/domain/constants/enums';
import { ValidationError } from '../../../shared/domain/domain-error';

/** One row of the configurable status list. */
export interface StatusDef {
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
  /** Cẩm nang post shown to the student while the dossier is in this status. */
  guidePostId?: string | null;
  isHidden: boolean;
}

export const usesTrack = (s: Pick<StatusDef, 'forVn' | 'forKr'>, track: Track) => (track === 'STUDY_FROM_VN' ? s.forVn : s.forKr);

/** Visible statuses of a track, in order. The first one is where every new dossier starts. */
export function trackStatuses<T extends StatusDef>(all: readonly T[], track: Track): T[] {
  return all.filter((s) => !s.isHidden && usesTrack(s, track)).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function startStatus<T extends StatusDef>(all: readonly T[], track: Track): T {
  const first = trackStatuses(all, track)[0];
  if (!first || first.kind !== 'NORMAL') throw new ValidationError('Dossier status list is not configured for this track');
  return first;
}

/** A branch member that is not the first of its group in the list (e.g. "Bị từ chối") is off the main path. */
function isOffPath(s: StatusDef, list: readonly StatusDef[]): boolean {
  if (!s.branchGroup) return false;
  return list.find((x) => x.branchGroup === s.branchGroup)?.id !== s.id;
}

/** Position of `current` in the list, also when it has been hidden since (then: where it would sit). */
function positionOf(list: readonly StatusDef[], current: StatusDef): number {
  const i = list.findIndex((s) => s.id === current.id);
  if (i >= 0) return i;
  const after = list.findIndex((s) => s.sortOrder > current.sortOrder);
  return (after < 0 ? list.length : after) - 0.5;
}

/** Default "next step": skips the other members of the current branch group, failed ends and off-path branches. */
export function nextStatus<T extends StatusDef>(list: readonly T[], current: StatusDef): T | null {
  let i = Math.floor(positionOf(list, current)) + 1;
  while (list[i] && ((current.branchGroup && list[i].branchGroup === current.branchGroup) || list[i].kind === 'FAIL_END' || isOffPath(list[i], list))) i++;
  return list[i] ?? null;
}

export function isBackward(list: readonly StatusDef[], from: StatusDef, to: StatusDef): boolean {
  return positionOf(list, to) < positionOf(list, from);
}

export const isEndStatus = (s: Pick<StatusDef, 'kind'>) => s.kind !== 'NORMAL';

/** Rules the super admin cannot break: each track starts with a normal status and keeps a success and a failed end. */
export function validateStatusConfig(all: readonly StatusDef[]): void {
  for (const track of ['STUDY_FROM_VN', 'MAJOR_IN_KR'] as const) {
    const list = trackStatuses(all, track);
    const label = track === 'STUDY_FROM_VN' ? 'Du học từ VN' : 'Lên chuyên ngành';
    if (!list.length || list[0].kind !== 'NORMAL') throw new ValidationError(`${label}: trạng thái đứng đầu phải là trạng thái thường`, { track });
    if (!list.some((s) => s.kind === 'SUCCESS_END')) throw new ValidationError(`${label}: cần ít nhất 1 trạng thái kết thúc thành công`, { track });
    if (!list.some((s) => s.kind === 'FAIL_END')) throw new ValidationError(`${label}: cần ít nhất 1 trạng thái kết thúc không thành công`, { track });
  }
}

export function firstFailEnd<T extends StatusDef>(all: readonly T[], track: Track): T {
  const s = trackStatuses(all, track).find((x) => x.kind === 'FAIL_END');
  if (!s) throw new ValidationError('No failed end status for this track');
  return s;
}
