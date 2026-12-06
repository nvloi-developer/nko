import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Locale } from '../../../shared/domain/constants/enums';
import { pickTranslation } from '../../../shared/domain/translation';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { DocNode } from '../domain/post-document';
import { PostCard, PostDetail, PostKpis, PostQuery, PublicListFilter } from '../application/post.ports';
import { orderedStages } from './post-content.mapper';

const cardInclude = (locale: Locale) => ({
  translations: { where: { locale }, select: { title: true, summary: true, readingMinutes: true } },
  stages: true,
  category: { select: { code: true, translations: true } },
  author: { select: { fullName: true, nickname: true, authorTitle: true, yearsExperience: true, avatarUrl: true } },
}) satisfies Prisma.PostInclude;

type CardRow = Prisma.PostGetPayload<{ include: ReturnType<typeof cardInclude> }>;

/** Published + translated into the requested language (no fallback: missing locale = hidden). */
const visible = (locale: Locale): Prisma.PostWhereInput => ({ deletedAt: null, status: 'PUBLISHED', translations: { some: { locale } } });

@Injectable()
export class PrismaPostQuery implements PostQuery {
  constructor(private readonly prisma: PrismaService) {}

  private toCard(r: CardRow, locale: Locale): PostCard {
    const t = r.translations[0];
    return {
      id: r.id, slug: r.slug, title: t?.title ?? r.slug, summary: t?.summary ?? '', coverUrl: r.coverUrl,
      category: { code: r.category.code, name: pickTranslation(r.category.translations, locale)?.name ?? r.category.code },
      stages: orderedStages(r.stages),
      author: { nickname: r.author.nickname || r.author.fullName, title: r.author.authorTitle, years: r.author.yearsExperience, avatarUrl: r.author.avatarUrl },
      readingMinutes: t?.readingMinutes ?? 1, updatedAt: r.contentUpdatedAt, isPinned: r.isPinned,
    };
  }

  private where(f: Omit<PublicListFilter, 'limit' | 'offset'>): Prisma.PostWhereInput {
    const term = f.q?.trim();
    return {
      ...visible(f.locale),
      ...(f.stage ? { stages: { some: { stage: f.stage } } } : {}),
      ...(f.generalOnly ? { stages: { none: {} } } : {}),
      ...(f.categoryCode ? { category: { code: f.categoryCode } } : {}),
      ...(term ? {
        AND: [{ translations: { some: { locale: f.locale, OR: [{ title: { contains: term, mode: 'insensitive' as const } }, { summary: { contains: term, mode: 'insensitive' as const } }] } } }],
      } : {}),
    };
  }

  async listPublished(f: PublicListFilter): Promise<{ items: PostCard[]; total: number }> {
    const where = this.where(f);
    const [total, rows] = await Promise.all([
      this.prisma.post.count({ where }),
      this.prisma.post.findMany({ where, include: cardInclude(f.locale), orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }], skip: f.offset, take: f.limit }),
    ]);
    return { total, items: rows.map((r) => this.toCard(r, f.locale)) };
  }

  async stageCounts(locale: Locale): Promise<Record<number, number>> {
    const rows = await this.prisma.postStage.groupBy({ by: ['stage'], where: { post: visible(locale) }, _count: { _all: true } });
    return Object.fromEntries(rows.map((r) => [r.stage, r._count._all]));
  }

  async categoryCounts(locale: Locale, stage?: number): Promise<{ code: string; name: string; count: number }[]> {
    const cats = await this.prisma.postCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { translations: true, _count: { select: { posts: { where: { ...visible(locale), ...(stage ? { stages: { some: { stage } } } : {}) } } } } },
    });
    return cats.map((c) => ({ code: c.code, name: pickTranslation(c.translations, locale)?.name ?? c.code, count: c._count.posts }));
  }

  async popular(locale: Locale, from: Date, limit: number): Promise<PostCard[]> {
    const top = await this.prisma.analyticsEvent.groupBy({
      by: ['postId'], where: { type: 'POST_VIEW', createdAt: { gte: from }, postId: { not: null } },
      _count: { _all: true }, orderBy: { _count: { postId: 'desc' } }, take: limit * 3,
    });
    const ids = top.map((t) => t.postId!);
    const cards = ids.length ? await this.cardsByIds(ids, locale) : [];
    const ranked = ids.map((id) => cards.find((c) => c.id === id)).filter((c): c is PostCard => !!c).slice(0, limit);
    if (ranked.length >= limit) return ranked;
    // Not enough traffic yet (new site): fill with the newest posts.
    const fill = await this.listPublished({ locale, limit: limit * 2, offset: 0 });
    return [...ranked, ...fill.items.filter((c) => !ranked.some((r) => r.id === c.id))].slice(0, limit);
  }

  async pinnedForStage(locale: Locale, stage: number): Promise<PostCard | null> {
    const base: Prisma.PostWhereInput = { ...visible(locale), stages: { some: { stage } } };
    const r = (await this.prisma.post.findFirst({ where: { ...base, isPinned: true }, include: cardInclude(locale), orderBy: { pinnedAt: 'desc' } }))
      ?? (await this.prisma.post.findFirst({ where: { ...base, stages: { some: { stage, isPrimary: true } } }, include: cardInclude(locale), orderBy: { publishedAt: 'asc' } }));
    return r ? this.toCard(r, locale) : null;
  }

  async topForStage(locale: Locale, stage: number, from: Date, limit: number): Promise<PostCard[]> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT p.id FROM posts p
      JOIN post_stages ps ON ps.post_id = p.id AND ps.stage = ${stage}
      JOIN post_translations t ON t.post_id = p.id AND t.locale = ${locale}::locale
      LEFT JOIN LATERAL (SELECT count(*) AS v FROM analytics_events e WHERE e.post_id = p.id AND e.type = 'POST_VIEW' AND e.created_at >= ${from}) ev ON true
      WHERE p.deleted_at IS NULL AND p.status = 'PUBLISHED'
      ORDER BY p.is_pinned DESC, p.pinned_at DESC NULLS LAST, ev.v DESC, p.published_at DESC
      LIMIT ${limit}`;
    const cards = await this.cardsByIds(rows.map((r) => r.id), locale);
    return rows.map((r) => cards.find((c) => c.id === r.id)).filter((c): c is PostCard => !!c);
  }

  async detail(slug: string, locale: Locale): Promise<PostDetail | null> {
    const r = await this.prisma.post.findFirst({
      where: { ...visible(locale), slug },
      include: {
        ...cardInclude(locale),
        translations: { select: { locale: true, title: true, summary: true, readingMinutes: true, quickAnswers: true, body: true } },
        schools: { orderBy: { sortOrder: 'asc' }, select: { schoolId: true } },
      },
    });
    if (!r) return null;
    const t = r.translations.find((x) => x.locale === locale)!;
    const card = this.toCard({ ...r, translations: [t] } as unknown as CardRow, locale);
    return {
      ...card, quickAnswers: t.quickAnswers, body: t.body as unknown as DocNode, publishedAt: r.publishedAt,
      schoolIds: r.schools.map((s) => s.schoolId), locales: r.translations.map((x) => x.locale as Locale), linkedPosts: [],
    };
  }

  async cardsByIds(ids: string[], locale: Locale): Promise<PostCard[]> {
    if (!ids.length) return [];
    const rows = await this.prisma.post.findMany({ where: { ...visible(locale), id: { in: ids } }, include: cardInclude(locale) });
    return rows.map((r) => this.toCard(r, locale));
  }

  async cardsBySlugs(slugs: string[], locale: Locale): Promise<PostCard[]> {
    if (!slugs.length) return [];
    const rows = await this.prisma.post.findMany({ where: { ...visible(locale), slug: { in: slugs } }, include: cardInclude(locale) });
    return rows.map((r) => this.toCard(r, locale));
  }

  async forSchool(schoolId: string, locale: Locale, limit: number): Promise<PostCard[]> {
    const rows = await this.prisma.post.findMany({
      where: { ...visible(locale), schools: { some: { schoolId } } }, include: cardInclude(locale), orderBy: { publishedAt: 'desc' }, take: limit,
    });
    return rows.map((r) => this.toCard(r, locale));
  }

  async publishedId(id: string): Promise<boolean> {
    return !!(await this.prisma.post.findFirst({ where: { id, deletedAt: null, status: 'PUBLISHED' }, select: { id: true } }));
  }

  async addFeedback(postId: string, helpful: boolean, reason: string | null): Promise<void> {
    await this.prisma.postFeedback.create({ data: { postId, helpful, reason } });
  }

  async savedIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.savedPost.findMany({ where: { userId, post: { deletedAt: null, status: 'PUBLISHED' } }, orderBy: { createdAt: 'desc' }, select: { postId: true } });
    return rows.map((r) => r.postId);
  }

  async save(userId: string, postId: string): Promise<void> {
    await this.prisma.savedPost.upsert({ where: { userId_postId: { userId, postId } }, create: { userId, postId }, update: {} });
  }

  async unsave(userId: string, postId: string): Promise<void> {
    await this.prisma.savedPost.deleteMany({ where: { userId, postId } });
  }

  /** 30-day Cẩm nang KPIs (CMS posts screen, super_admin). */
  async kpis(from: Date): Promise<PostKpis> {
    const [ev] = await this.prisma.$queryRaw<{ reads: bigint; readers: bigint; sessions: bigint; onward: bigint }[]>`
      WITH pv AS (SELECT session_id, visitor_id FROM analytics_events WHERE type = 'POST_VIEW' AND created_at >= ${from}),
      s AS (SELECT DISTINCT session_id FROM pv),
      onward AS (
        SELECT s.session_id FROM s JOIN analytics_events e ON e.session_id = s.session_id AND e.type = 'PAGE_VIEW' AND e.created_at >= ${from}
        GROUP BY s.session_id HAVING count(*) >= 2)
      SELECT (SELECT count(*) FROM pv) AS reads, (SELECT count(DISTINCT visitor_id) FROM pv) AS readers,
             (SELECT count(*) FROM s) AS sessions, (SELECT count(*) FROM onward) AS onward`;
    const [ld] = await this.prisma.$queryRaw<{ n: bigint }[]>`
      SELECT count(DISTINCT lead_id) AS n FROM lead_interests WHERE source = 'BLOG_POST' AND created_at >= ${from}`;
    const reads = Number(ev.reads), readers = Number(ev.readers), sessions = Number(ev.sessions), leads = Number(ld.n);
    return {
      reads, readers, leads,
      leadsPer100Readers: readers ? Math.round((leads / readers) * 1000) / 10 : null,
      onwardRate: sessions ? Math.round((Number(ev.onward) / sessions) * 100) : null,
    };
  }
}
