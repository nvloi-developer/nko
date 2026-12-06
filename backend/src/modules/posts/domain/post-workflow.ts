import { PostRevisionStatus, PostStatus } from '../../../shared/domain/constants/enums';
import { ConflictError, PermissionDeniedError, ValidationError } from '../../../shared/domain/domain-error';

/**
 * Cẩm nang review flow (Ngọc 06/12/2026):
 *   admin: Nháp → Gửi duyệt → (super_admin) Duyệt và đăng / Hẹn giờ / Trả lại (ghi chú bắt buộc)
 *   super_admin writing: publish now or schedule directly.
 *   Editing a PUBLISHED post opens a revision; the live version stays until the revision is approved.
 */
export interface WorkflowSubject {
  status: PostStatus;
  authorId: string;
  revisionStatus: PostRevisionStatus | null;
}

export interface WorkflowActor {
  id: string;
  isSuperAdmin: boolean;
}

export const REVIEW_NOTE_MAX = 1000;

const isLive = (s: PostStatus) => s === PostStatus.PUBLISHED;

/** Admins only touch their own posts; super_admin touches all. */
export function assertOwnerOrSuper(p: WorkflowSubject, a: WorkflowActor): void {
  if (!a.isSuperAdmin && p.authorId !== a.id) throw new PermissionDeniedError('Not your post');
}

/** Where an edit goes: the post itself, or its revision (published posts). */
export function editTarget(p: WorkflowSubject, a: WorkflowActor): 'post' | 'revision' {
  assertOwnerOrSuper(p, a);
  if (p.status === PostStatus.ARCHIVED) throw new ConflictError('POST_ARCHIVED', 'Restore the post before editing');
  if (isLive(p.status)) {
    if (!a.isSuperAdmin && p.revisionStatus === PostRevisionStatus.IN_REVIEW) {
      throw new ConflictError('POST_IN_REVIEW', 'This edit is waiting for review');
    }
    return 'revision';
  }
  if (!a.isSuperAdmin && (p.status === PostStatus.IN_REVIEW || p.status === PostStatus.SCHEDULED)) {
    throw new ConflictError('POST_IN_REVIEW', 'This post is waiting for review');
  }
  return 'post';
}

/** Admin "Gửi duyệt". */
export function assertCanSubmit(p: WorkflowSubject, a: WorkflowActor): 'post' | 'revision' {
  const target = editTarget(p, a);
  if (target === 'post' && ![PostStatus.DRAFT, PostStatus.RETURNED].includes(p.status as 'DRAFT' | 'RETURNED')) {
    throw new ConflictError('POST_BAD_STATE', 'Only drafts or returned posts can be sent to review');
  }
  return target;
}

/** super_admin decisions on something waiting for review. */
export function assertCanReview(p: WorkflowSubject, a: WorkflowActor): 'post' | 'revision' {
  if (!a.isSuperAdmin) throw new PermissionDeniedError('Only super_admin reviews posts');
  if (p.revisionStatus === PostRevisionStatus.IN_REVIEW) return 'revision';
  if (p.status === PostStatus.IN_REVIEW) return 'post';
  throw new ConflictError('POST_NOT_IN_REVIEW', 'Nothing is waiting for review');
}

export function cleanReviewNote(note: string | undefined | null): string {
  const n = (note ?? '').trim();
  if (!n) throw new ValidationError('A note is required when returning a post');
  if (n.length > REVIEW_NOTE_MAX) throw new ValidationError('Note is too long');
  return n;
}

export function assertFuture(at: Date, now: Date): void {
  if (Number.isNaN(at.getTime()) || at.getTime() <= now.getTime() + 60_000) {
    throw new ValidationError('Pick a time at least one minute from now');
  }
}

/** Tab key of the CMS list for a post. */
export function workflowTab(p: { status: PostStatus; revisionStatus: PostRevisionStatus | null }): PostStatus {
  if (p.status === PostStatus.PUBLISHED && p.revisionStatus) return p.revisionStatus as PostStatus;
  return p.status;
}
