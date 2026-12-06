import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Prisma } from '@prisma/client';
import { Locale, PostRevisionStatus, PostStatus } from '../../../shared/domain/constants/enums';
import { Paginated } from '../../../shared/application/paginated';
import { mapPrismaError, PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { PostContent } from '../domain/post';
import {
  AdminPostFilter, AdminPostListItem, POST_TABS, PostAggregate, PostRepository, PostRevisionRecord, PostStatePatch, PostTab,
} from '../application/post.ports';
import { contentInclude, contentToJson, jsonToContent, orderedStages, rowToContent } from './post-content.mapper';

const personName = (p: { fullName: string; nickname: string | null }) => p.nickname || p.fullName;

@Injectable()
export class PrismaPostRepository implements PostRepository {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}
  private get tx() {
    return this.txHost.tx;
  }

  async findById(id: string): Promise<PostAggregate | null> {
    const r = await this.tx.post.findFirst({
      where: { id, deletedAt: null },
      include: { ...contentInclude, author: { select: { id: true, fullName: true, nickname: true } }, revision: true },
    });
    if (!r) return null;
    const rev = r.revision;
    const revision: PostRevisionRecord | null = rev ? {
      status: rev.status as PostRevisionStatus, content: jsonToContent(rev.data), editorId: rev.editorId, reviewNote: rev.reviewNote,
      submittedAt: rev.submittedAt, scheduledAt: rev.scheduledAt, updatedAt: rev.updatedAt,
    } : null;
    return {
      id: r.id, status: r.status as PostStatus, authorId: r.authorId, author: { id: r.author.id, name: personName(r.author) },
      isPinned: r.isPinned, reviewNote: r.reviewNote, submittedAt: r.submittedAt, scheduledAt: r.scheduledAt, publishedAt: r.publishedAt,
      reviewedAt: r.reviewedAt, contentUpdatedAt: r.contentUpdatedAt, updatedAt: r.updatedAt, content: rowToContent(r), revision,
    };
  }

  async create(c: PostContent, authorId: string, state: PostStatePatch): Promise<string> {
    try {
      const row = await this.tx.post.create({
        data: { slug: c.slug, categoryId: c.categoryId, coverUrl: c.coverUrl, authorId, ...state, status: state.status ?? PostStatus.DRAFT },
        select: { id: true },
      });
      await this.writeChildren(row.id, c);
      return row.id;
    } catch (e) {
      mapPrismaError(e, 'POST_SLUG_EXISTS', 'post');
    }
  }

  async saveContent(id: string, c: PostContent): Promise<void> {
    try {
      await this.tx.post.update({ where: { id }, data: { slug: c.slug, categoryId: c.categoryId, coverUrl: c.coverUrl } });
    } catch (e) {
      mapPrismaError(e, 'POST_SLUG_EXISTS', 'post');
    }
    await this.tx.postTranslation.deleteMany({ where: { postId: id } });
    await this.tx.postStage.deleteMany({ where: { postId: id } });
    await this.tx.postSchool.deleteMany({ where: { postId: id } });
    await this.writeChildren(id, c);
  }

  private async writeChildren(id: string, c: PostContent): Promise<void> {
    await this.tx.postTranslation.createMany({
      data: c.translations.map((t) => ({
        postId: id, locale: t.locale, title: t.title, summary: t.summary, quickAnswers: t.quickAnswers,
        body: t.body as unknown as Prisma.InputJsonValue, readingMinutes: t.readingMinutes,
      })),
    });
    if (c.stages.length) await this.tx.postStage.createMany({ data: c.stages.map((stage, i) => ({ postId: id, stage, isPrimary: i === 0 })) });
    if (c.schoolIds.length) await this.tx.postSchool.createMany({ data: c.schoolIds.map((schoolId, i) => ({ postId: id, schoolId, sortOrder: i })) });
  }

  async setState(id: string, patch: PostStatePatch): Promise<void> {
    await this.tx.post.update({ where: { id }, data: patch });
  }

  async upsertRevision(id: string, r: Omit<PostRevisionRecord, 'updatedAt'>): Promise<void> {
    const data = {
      status: r.status, data: contentToJson(r.content), editorId: r.editorId, reviewNote: r.reviewNote, submittedAt: r.submittedAt, scheduledAt: r.scheduledAt,
    };
    await this.tx.postRevision.upsert({ where: { postId: id }, create: { postId: id, ...data }, update: data });
  }

  async deleteRevision(id: string): Promise<void> {
    await this.tx.postRevision.deleteMany({ where: { postId: id } });
  }

  async setPinned(id: string, pinned: boolean, at: Date): Promise<void> {
    await this.tx.post.update({ where: { id }, data: { isPinned: pinned, pinnedAt: pinned ? at : null } });
  }

  async softDelete(id: string): Promise<void> {
    // Free the slug so a new post can reuse it.
    await this.tx.post.update({ where: { id }, data: { deletedAt: new Date(), slug: `deleted-${id}`, isPinned: false } });
    await this.tx.postRevision.deleteMany({ where: { postId: id } });
  }

  async slugTaken(slug: string, exceptId?: string): Promise<boolean> {
    const hit = await this.tx.post.findFirst({ where: { slug, ...(exceptId ? { id: { not: exceptId } } : {}) }, select: { id: true } });
    return !!hit;
  }

  async invalidRefs(categoryId: string, schoolIds: string[]): Promise<string[]> {
    const invalid: string[] = [];
    const cat = await this.tx.postCategory.findUnique({ where: { id: categoryId }, select: { id: true } }).catch(() => null);
    if (!cat) invalid.push(categoryId);
    if (schoolIds.length) {
      const found = await this.tx.school.findMany({ where: { id: { in: schoolIds }, deletedAt: null }, select: { id: true } });
      const ok = new Set(found.map((s) => s.id));
      invalid.push(...schoolIds.filter((i) => !ok.has(i)));
    }
    return invalid;
  }

  /** Tab → where. Revisions of published posts show in their own tab (and the post stays under Đã đăng). */
  private tabWhere(tab: PostTab): Prisma.PostWhereInput {
    if (tab === 'PUBLISHED' || tab === 'ARCHIVED') return { status: tab };
    const revisionTab = tab as PostRevisionStatus;
    return { OR: [{ status: tab }, { status: PostStatus.PUBLISHED, revision: { status: revisionTab } }] };
  }

  async list(f: AdminPostFilter): Promise<Paginated<AdminPostListItem>> {
    const where: Prisma.PostWhereInput = {
      deletedAt: null,
      ...this.tabWhere(f.tab),
      ...(f.authorId ? { authorId: f.authorId } : {}),
      ...(f.categoryId ? { categoryId: f.categoryId } : {}),
      ...(f.q?.trim() ? { translations: { some: { title: { contains: f.q.trim(), mode: 'insensitive' as const } } } } : {}),
    };
    const order: Prisma.PostOrderByWithRelationInput[] =
      f.tab === 'PUBLISHED' || f.tab === 'ARCHIVED' ? [{ publishedAt: 'desc' }] : f.tab === 'SCHEDULED' ? [{ scheduledAt: 'asc' }] : [{ updatedAt: 'desc' }];
    const [total, rows] = await Promise.all([
      this.tx.post.count({ where }),
      this.tx.post.findMany({
        where, orderBy: order, skip: (f.page - 1) * f.pageSize, take: f.pageSize,
        include: {
          translations: { select: { locale: true, title: true } },
          stages: true,
          category: { include: { translations: { where: { locale: 'vi' } } } },
          author: { select: { id: true, fullName: true, nickname: true } },
          revision: { select: { status: true, data: true, reviewNote: true, submittedAt: true, scheduledAt: true, updatedAt: true } },
        },
      }),
    ]);
    const ids = rows.map((r) => r.id);
    const stats = await this.stats(ids, f.statsFrom);
    const items = rows.map((r): AdminPostListItem => {
      const showRevision = !!r.revision && f.tab !== 'PUBLISHED';
      const revContent = showRevision ? jsonToContent(r.revision!.data) : null;
      const s = stats.get(r.id);
      return {
        id: r.id, slug: r.slug,
        title: revContent?.translations.find((t) => t.locale === 'vi')?.title ?? r.translations.find((t) => t.locale === 'vi')?.title ?? r.slug,
        status: r.status as PostStatus, revisionStatus: (r.revision?.status as PostRevisionStatus) ?? null,
        categoryId: r.categoryId, categoryName: r.category.translations[0]?.name ?? r.category.code,
        author: { id: r.author.id, name: personName(r.author) },
        stages: revContent ? revContent.stages : orderedStages(r.stages),
        locales: (revContent ? revContent.translations : r.translations).map((t) => t.locale as Locale),
        isPinned: r.isPinned,
        reviewNote: showRevision ? r.revision!.reviewNote : r.reviewNote,
        submittedAt: showRevision ? r.revision!.submittedAt : r.submittedAt,
        scheduledAt: showRevision ? r.revision!.scheduledAt : r.scheduledAt,
        publishedAt: r.publishedAt,
        updatedAt: showRevision ? r.revision!.updatedAt : r.updatedAt,
        views30d: s?.views ?? 0, leads30d: s?.leads ?? 0, helpfulPct: s?.helpfulPct ?? null,
      };
    });
    return { items, page: f.page, pageSize: f.pageSize, total };
  }

  private async stats(ids: string[], from: Date): Promise<Map<string, { views: number; leads: number; helpfulPct: number | null }>> {
    const out = new Map<string, { views: number; leads: number; helpfulPct: number | null }>();
    if (!ids.length) return out;
    const [views, leads, fb] = await Promise.all([
      this.tx.analyticsEvent.groupBy({ by: ['postId'], where: { type: 'POST_VIEW', postId: { in: ids }, createdAt: { gte: from } }, _count: { _all: true } }),
      this.tx.$queryRaw<{ post_id: string; n: bigint }[]>`
        SELECT post_id, count(DISTINCT lead_id) AS n FROM lead_interests
        WHERE post_id::text IN (${Prisma.join(ids)}) AND created_at >= ${from} GROUP BY post_id`,
      this.tx.$queryRaw<{ post_id: string; yes: bigint; total: bigint }[]>`
        SELECT post_id, count(*) FILTER (WHERE helpful) AS yes, count(*) AS total FROM post_feedback
        WHERE post_id::text IN (${Prisma.join(ids)}) GROUP BY post_id`,
    ]);
    for (const id of ids) out.set(id, { views: 0, leads: 0, helpfulPct: null });
    views.forEach((v) => { if (v.postId) out.get(v.postId)!.views = v._count._all; });
    leads.forEach((l) => { out.get(l.post_id)!.leads = Number(l.n); });
    fb.forEach((x) => { const t = Number(x.total); out.get(x.post_id)!.helpfulPct = t ? Math.round((Number(x.yes) / t) * 100) : null; });
    return out;
  }

  async tabCounts(authorId?: string): Promise<Record<PostTab, number>> {
    const entries = await Promise.all(POST_TABS.map(async (tab) => [tab, await this.tx.post.count({ where: { deletedAt: null, ...this.tabWhere(tab), ...(authorId ? { authorId } : {}) } })] as const));
    return Object.fromEntries(entries) as Record<PostTab, number>;
  }

  async dueScheduled(now: Date): Promise<{ posts: string[]; revisions: string[] }> {
    const [posts, revisions] = await Promise.all([
      this.tx.post.findMany({ where: { deletedAt: null, status: 'SCHEDULED', scheduledAt: { lte: now } }, select: { id: true }, take: 50 }),
      this.tx.postRevision.findMany({ where: { status: 'SCHEDULED', scheduledAt: { lte: now }, post: { deletedAt: null, status: 'PUBLISHED' } }, select: { postId: true }, take: 50 }),
    ]);
    return { posts: posts.map((p) => p.id), revisions: revisions.map((r) => r.postId) };
  }

  async options(q: string | undefined, limit: number): Promise<{ id: string; slug: string; title: string }[]> {
    const term = q?.trim();
    const rows = await this.tx.postTranslation.findMany({
      where: {
        locale: 'vi', post: { deletedAt: null, status: 'PUBLISHED' },
        ...(term ? { title: { contains: term, mode: 'insensitive' as const } } : {}),
      },
      select: { title: true, post: { select: { id: true, slug: true } } },
      orderBy: { post: { publishedAt: 'desc' } },
      take: limit,
    });
    return rows.map((r) => ({ id: r.post.id, slug: r.post.slug, title: r.title }));
  }
}
