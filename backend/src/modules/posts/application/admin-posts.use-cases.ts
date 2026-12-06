import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Actor } from '../../../shared/domain/actor';
import { AuditAction, PostRevisionStatus, PostStatus } from '../../../shared/domain/constants/enums';
import { CACHE_TAGS } from '../../../shared/domain/constants/cache-tags';
import { ConflictError, NotFoundError, PermissionDeniedError, ValidationError } from '../../../shared/domain/domain-error';
import { assertSuperAdmin } from '../../../shared/domain/assignment-scope';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { CLOCK, Clock } from '../../../shared/application/ports/clock.port';
import { CONTENT_REVALIDATOR, ContentRevalidator } from '../../../shared/application/ports/content-revalidator.port';
import { Paginated } from '../../../shared/application/paginated';
import { assertReadyToPublish, normalizePostContent, PostContent, PostContentInput } from '../domain/post';
import { assertCanReview, assertCanSubmit, assertFuture, assertOwnerOrSuper, cleanReviewNote, editTarget, WorkflowSubject } from '../domain/post-workflow';
import {
  AdminPostFilter, AdminPostListItem, POST_QUERY, POST_REPOSITORY, PostAggregate, PostKpis, PostQuery, PostRepository, PostTab,
} from './post.ports';

/** What the editor buttons ask for. */
export type SaveIntent = 'draft' | 'submit' | 'publish' | 'schedule';

export interface SavePostCommand {
  content: PostContentInput;
  intent: SaveIntent;
  scheduledAt?: Date;
}

const KPI_DAYS = 30;
const subject = (p: PostAggregate): WorkflowSubject => ({ status: p.status, authorId: p.authorId, revisionStatus: p.revision?.status ?? null });
const title = (c: PostContent) => c.translations.find((t) => t.locale === 'vi')?.title ?? c.slug;
const snapshot = (c: PostContent) => ({
  slug: c.slug, categoryId: c.categoryId, stages: c.stages, schoolIds: c.schoolIds, coverUrl: c.coverUrl,
  titles: Object.fromEntries(c.translations.map((t) => [t.locale, t.title])),
});

@Injectable()
export class AdminPostsUseCase {
  constructor(
    @Inject(POST_REPOSITORY) private readonly repo: PostRepository,
    @Inject(POST_QUERY) private readonly query: PostQuery,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CONTENT_REVALIDATOR) private readonly revalidator: ContentRevalidator,
  ) {}

  async list(f: Omit<AdminPostFilter, 'authorId' | 'statsFrom'>, actor: Actor): Promise<Paginated<AdminPostListItem> & { counts: Record<PostTab, number>; kpis: PostKpis | null }> {
    const authorId = actor.isSuperAdmin ? undefined : actor.id;
    const statsFrom = new Date(this.clock.now().getTime() - KPI_DAYS * 86_400_000);
    const [page, counts, kpis] = await Promise.all([
      this.repo.list({ ...f, authorId, statsFrom }),
      this.repo.tabCounts(authorId),
      actor.isSuperAdmin ? this.query.kpis(statsFrom) : Promise.resolve(null),
    ]);
    return { ...page, counts, kpis };
  }

  /** Admins cannot see other people's posts (hidden as not found). */
  async get(id: string, actor: Actor): Promise<PostAggregate> {
    const p = await this.repo.findById(id);
    if (!p || (!actor.isSuperAdmin && p.authorId !== actor.id)) throw new NotFoundError('post', id);
    return p;
  }

  options(q: string | undefined) {
    return this.repo.options(q, 100);
  }

  async create(cmd: SavePostCommand, actor: Actor): Promise<string> {
    const id = await this.persistCreate(cmd, actor);
    if (cmd.intent === 'publish') await this.revalidate();
    return id;
  }

  async update(id: string, cmd: SavePostCommand, actor: Actor): Promise<void> {
    const live = await this.persistUpdate(id, cmd, actor);
    if (live) await this.revalidate();
  }

  async approve(id: string, actor: Actor): Promise<void> {
    await this.persistApprove(id, actor);
    await this.revalidate();
  }

  @Transactional()
  async schedule(id: string, at: Date, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    assertFuture(at, this.clock.now());
    const p = await this.get(id, actor);
    const target = p.revision ? 'revision' : p.status === PostStatus.PUBLISHED ? null : 'post';
    if (!target) throw new ConflictError('POST_BAD_STATE', 'Nothing to schedule');
    if (target === 'revision') {
      assertReadyToPublish(p.revision!.content);
      await this.repo.upsertRevision(id, { ...p.revision!, status: PostRevisionStatus.SCHEDULED, scheduledAt: at, reviewNote: null });
    } else {
      assertReadyToPublish(p.content);
      await this.repo.setState(id, { status: PostStatus.SCHEDULED, scheduledAt: at, reviewNote: null, reviewedById: actor.id, reviewedAt: this.clock.now() });
    }
    await this.audit.record({ actor, action: AuditAction.STATUS_CHANGE, resource: 'post', resourceId: id, summary: `Hẹn giờ đăng bài "${title(p.content)}"`, after: { scheduledAt: at.toISOString(), revision: target === 'revision' } });
  }

  @Transactional()
  async unschedule(id: string, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    const p = await this.get(id, actor);
    if (p.revision?.status === PostRevisionStatus.SCHEDULED) {
      await this.repo.upsertRevision(id, { ...p.revision, status: PostRevisionStatus.IN_REVIEW, scheduledAt: null });
    } else if (p.status === PostStatus.SCHEDULED) {
      await this.repo.setState(id, { status: PostStatus.IN_REVIEW, scheduledAt: null });
    } else throw new ConflictError('POST_BAD_STATE', 'Post is not scheduled');
    await this.audit.record({ actor, action: AuditAction.STATUS_CHANGE, resource: 'post', resourceId: id, summary: `Huỷ hẹn giờ bài "${title(p.content)}"` });
  }

  @Transactional()
  async returnToAuthor(id: string, note: string, actor: Actor): Promise<void> {
    const p = await this.get(id, actor);
    const target = assertCanReview(subject(p), actor);
    const n = cleanReviewNote(note);
    if (target === 'revision') await this.repo.upsertRevision(id, { ...p.revision!, status: PostRevisionStatus.RETURNED, reviewNote: n });
    else await this.repo.setState(id, { status: PostStatus.RETURNED, reviewNote: n, reviewedById: actor.id, reviewedAt: this.clock.now() });
    await this.audit.record({ actor, action: AuditAction.STATUS_CHANGE, resource: 'post', resourceId: id, summary: `Trả lại bài "${title(p.content)}"`, after: { note: n } });
  }

  async archive(id: string, actor: Actor): Promise<void> {
    await this.persistArchive(id, actor, true);
    await this.revalidate();
  }

  async restore(id: string, actor: Actor): Promise<void> {
    await this.persistArchive(id, actor, false);
    await this.revalidate();
  }

  @Transactional()
  async remove(id: string, actor: Actor): Promise<void> {
    const p = await this.get(id, actor);
    assertOwnerOrSuper(subject(p), actor);
    if (p.status === PostStatus.PUBLISHED || p.status === PostStatus.SCHEDULED) {
      throw new ConflictError('POST_LIVE', 'Archive a published post instead of deleting it');
    }
    if (!actor.isSuperAdmin && p.status === PostStatus.IN_REVIEW) throw new ConflictError('POST_IN_REVIEW', 'This post is waiting for review');
    await this.repo.softDelete(id);
    await this.audit.record({ actor, action: AuditAction.DELETE, resource: 'post', resourceId: id, summary: `Xoá bài "${title(p.content)}"`, before: snapshot(p.content) });
  }

  /** Drops the pending edit of a published post. */
  @Transactional()
  async discardRevision(id: string, actor: Actor): Promise<void> {
    const p = await this.get(id, actor);
    assertOwnerOrSuper(subject(p), actor);
    if (!p.revision) throw new ConflictError('POST_NO_REVISION', 'There is no pending edit');
    await this.repo.deleteRevision(id);
    await this.audit.record({ actor, action: AuditAction.DELETE, resource: 'post_revision', resourceId: id, summary: `Huỷ bản sửa của bài "${title(p.content)}"` });
  }

  async pin(id: string, pinned: boolean, actor: Actor): Promise<void> {
    await this.persistPin(id, pinned, actor);
    await this.revalidate();
  }

  /** Worker: publish what is due. Returns how many items went live. */
  async publishDue(): Promise<number> {
    const now = this.clock.now();
    const due = await this.repo.dueScheduled(now);
    for (const id of due.posts) await this.publishScheduledPost(id, now);
    for (const id of due.revisions) await this.applyScheduledRevision(id, now);
    const n = due.posts.length + due.revisions.length;
    if (n) await this.revalidate();
    return n;
  }

  /* ───────── internals (each in one transaction) ───────── */

  private async checkContent(c: PostContent, exceptId?: string): Promise<void> {
    const invalid = await this.repo.invalidRefs(c.categoryId, c.schoolIds);
    if (invalid.length) throw new ValidationError('Unknown category or school', { ids: invalid });
    if (await this.repo.slugTaken(c.slug, exceptId)) throw new ConflictError('POST_SLUG_EXISTS', 'Another post already uses this link');
  }

  private assertIntentAllowed(intent: SaveIntent, actor: Actor): void {
    if ((intent === 'publish' || intent === 'schedule') && !actor.isSuperAdmin) throw new PermissionDeniedError('Only super_admin publishes posts');
    if (intent === 'submit' && actor.isSuperAdmin) throw new ValidationError('super_admin publishes directly');
  }

  @Transactional()
  private async persistCreate(cmd: SavePostCommand, actor: Actor): Promise<string> {
    this.assertIntentAllowed(cmd.intent, actor);
    const now = this.clock.now();
    const content = normalizePostContent(cmd.content);
    if (cmd.intent !== 'draft') assertReadyToPublish(content);
    if (cmd.intent === 'schedule') assertFuture(cmd.scheduledAt ?? new Date(NaN), now);
    await this.checkContent(content);
    const id = await this.repo.create(content, actor.id, {
      status: cmd.intent === 'submit' ? PostStatus.IN_REVIEW : cmd.intent === 'publish' ? PostStatus.PUBLISHED : cmd.intent === 'schedule' ? PostStatus.SCHEDULED : PostStatus.DRAFT,
      submittedAt: cmd.intent === 'submit' ? now : null,
      publishedAt: cmd.intent === 'publish' ? now : null,
      scheduledAt: cmd.intent === 'schedule' ? cmd.scheduledAt! : null,
      reviewedById: cmd.intent === 'publish' || cmd.intent === 'schedule' ? actor.id : null,
      reviewedAt: cmd.intent === 'publish' || cmd.intent === 'schedule' ? now : null,
      contentUpdatedAt: now,
    });
    await this.audit.record({ actor, action: AuditAction.CREATE, resource: 'post', resourceId: id, summary: `Tạo bài "${title(content)}" (${cmd.intent})`, after: snapshot(content) });
    return id;
  }

  /** Returns true when the live website content changed. */
  @Transactional()
  private async persistUpdate(id: string, cmd: SavePostCommand, actor: Actor): Promise<boolean> {
    this.assertIntentAllowed(cmd.intent, actor);
    const now = this.clock.now();
    const p = await this.get(id, actor);
    const target = cmd.intent === 'submit' ? assertCanSubmit(subject(p), actor) : editTarget(subject(p), actor);
    const content = normalizePostContent(cmd.content);
    if (cmd.intent !== 'draft') assertReadyToPublish(content);
    if (cmd.intent === 'schedule') assertFuture(cmd.scheduledAt ?? new Date(NaN), now);
    await this.checkContent(content, id);
    let live = false;

    if (target === 'revision' && cmd.intent !== 'publish') {
      await this.repo.upsertRevision(id, {
        status: cmd.intent === 'submit' ? PostRevisionStatus.IN_REVIEW : cmd.intent === 'schedule' ? PostRevisionStatus.SCHEDULED : (p.revision?.status === PostRevisionStatus.RETURNED ? PostRevisionStatus.RETURNED : PostRevisionStatus.DRAFT),
        content, editorId: actor.id,
        reviewNote: cmd.intent === 'draft' ? p.revision?.reviewNote ?? null : null,
        submittedAt: cmd.intent === 'submit' ? now : p.revision?.submittedAt ?? null,
        scheduledAt: cmd.intent === 'schedule' ? cmd.scheduledAt! : null,
      });
    } else {
      await this.repo.saveContent(id, content);
      if (target === 'revision') {
        // super_admin "Đăng ngay" on a published post: apply directly.
        await this.repo.deleteRevision(id);
        await this.repo.setState(id, { contentUpdatedAt: now, reviewedById: actor.id, reviewedAt: now });
        live = true;
      } else if (cmd.intent === 'submit') {
        await this.repo.setState(id, { status: PostStatus.IN_REVIEW, submittedAt: now, reviewNote: null });
      } else if (cmd.intent === 'publish') {
        await this.repo.setState(id, { status: PostStatus.PUBLISHED, publishedAt: p.publishedAt ?? now, contentUpdatedAt: now, reviewNote: null, reviewedById: actor.id, reviewedAt: now, scheduledAt: null });
        live = true;
      } else if (cmd.intent === 'schedule') {
        await this.repo.setState(id, { status: PostStatus.SCHEDULED, scheduledAt: cmd.scheduledAt!, reviewNote: null, reviewedById: actor.id, reviewedAt: now });
      } else {
        await this.repo.setState(id, { contentUpdatedAt: now });
      }
    }
    await this.audit.record({
      actor, action: AuditAction.UPDATE, resource: target === 'revision' && !live ? 'post_revision' : 'post', resourceId: id,
      summary: `Sửa bài "${title(content)}" (${cmd.intent})`, before: snapshot(p.revision?.content ?? p.content), after: snapshot(content),
    });
    return live;
  }

  @Transactional()
  private async persistApprove(id: string, actor: Actor): Promise<void> {
    const now = this.clock.now();
    const p = await this.get(id, actor);
    const target = assertCanReview(subject(p), actor);
    if (target === 'revision') {
      const c = p.revision!.content;
      assertReadyToPublish(c);
      await this.checkContent(c, id);
      await this.repo.saveContent(id, c);
      await this.repo.deleteRevision(id);
      await this.repo.setState(id, { contentUpdatedAt: now, reviewedById: actor.id, reviewedAt: now });
    } else {
      assertReadyToPublish(p.content);
      await this.repo.setState(id, { status: PostStatus.PUBLISHED, publishedAt: p.publishedAt ?? now, contentUpdatedAt: now, reviewNote: null, reviewedById: actor.id, reviewedAt: now, scheduledAt: null });
    }
    await this.audit.record({ actor, action: AuditAction.STATUS_CHANGE, resource: 'post', resourceId: id, summary: `Duyệt và đăng bài "${title(p.revision?.content ?? p.content)}"`, after: { revision: target === 'revision' } });
  }

  @Transactional()
  private async persistArchive(id: string, actor: Actor, archive: boolean): Promise<void> {
    assertSuperAdmin(actor);
    const p = await this.get(id, actor);
    if (archive && p.status !== PostStatus.PUBLISHED) throw new ConflictError('POST_BAD_STATE', 'Only published posts can be archived');
    if (!archive && p.status !== PostStatus.ARCHIVED) throw new ConflictError('POST_BAD_STATE', 'Post is not archived');
    if (archive && p.revision) await this.repo.deleteRevision(id);
    await this.repo.setState(id, { status: archive ? PostStatus.ARCHIVED : PostStatus.PUBLISHED });
    if (archive && p.isPinned) await this.repo.setPinned(id, false, this.clock.now());
    await this.audit.record({ actor, action: AuditAction.STATUS_CHANGE, resource: 'post', resourceId: id, summary: `${archive ? 'Lưu trữ' : 'Khôi phục'} bài "${title(p.content)}"` });
  }

  @Transactional()
  private async persistPin(id: string, pinned: boolean, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    const p = await this.get(id, actor);
    if (pinned && p.status !== PostStatus.PUBLISHED) throw new ConflictError('POST_BAD_STATE', 'Only published posts can be pinned');
    await this.repo.setPinned(id, pinned, this.clock.now());
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'post', resourceId: id, summary: `${pinned ? 'Ghim' : 'Bỏ ghim'} bài "${title(p.content)}"` });
  }

  @Transactional()
  private async publishScheduledPost(id: string, now: Date): Promise<void> {
    const p = await this.repo.findById(id);
    if (!p || p.status !== PostStatus.SCHEDULED) return;
    await this.repo.setState(id, { status: PostStatus.PUBLISHED, publishedAt: p.publishedAt ?? now, contentUpdatedAt: now, scheduledAt: null });
    await this.audit.record({ actor: null, action: AuditAction.STATUS_CHANGE, resource: 'post', resourceId: id, summary: `Tự đăng bài "${title(p.content)}" theo lịch` });
  }

  @Transactional()
  private async applyScheduledRevision(id: string, now: Date): Promise<void> {
    const p = await this.repo.findById(id);
    if (!p?.revision || p.revision.status !== PostRevisionStatus.SCHEDULED) return;
    if (await this.repo.slugTaken(p.revision.content.slug, id)) return; // stays scheduled; visible in the CMS
    await this.repo.saveContent(id, p.revision.content);
    await this.repo.deleteRevision(id);
    await this.repo.setState(id, { contentUpdatedAt: now });
    await this.audit.record({ actor: null, action: AuditAction.UPDATE, resource: 'post', resourceId: id, summary: `Tự áp dụng bản sửa bài "${title(p.revision.content)}" theo lịch` });
  }

  private revalidate(): Promise<void> {
    return this.revalidator.revalidate([CACHE_TAGS.posts]);
  }
}
