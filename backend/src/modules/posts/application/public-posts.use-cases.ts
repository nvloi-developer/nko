import { Inject, Injectable } from '@nestjs/common';
import { Locale, POST_STAGES } from '../../../shared/domain/constants/enums';
import { NotFoundError, ValidationError } from '../../../shared/domain/domain-error';
import { CLOCK, Clock } from '../../../shared/application/ports/clock.port';
import { documentPostSlugs } from '../domain/post-document';
import { POST_QUERY, PostCard, PostDetail, PostQuery } from './post.ports';

export const POST_PUBLIC_LIMITS = {
  pageSize: 12,
  maxPageSize: 24,
  popular: 5,
  popularDays: 7,
  journeyDays: 30,
  journeyPerStage: 3,
  related: 3,
  general: 8,
  forSchool: 3,
  suggestions: 5,
  cardIds: 50,
  feedbackReason: 300,
} as const;

const DAY = 86_400_000;

export interface ListPageQuery {
  locale: Locale;
  stage?: number;
  category?: string;
  q?: string;
  page: number;
  pageSize: number;
}

/** Website read side of Cẩm nang. Missing translation = post hidden in that language (no fallback). */
@Injectable()
export class PublicPostsUseCase {
  constructor(@Inject(POST_QUERY) private readonly query: PostQuery, @Inject(CLOCK) private readonly clock: Clock) {}

  private assertStage(stage?: number): void {
    if (stage !== undefined && !(POST_STAGES as readonly number[]).includes(stage)) throw new ValidationError('Unknown stage');
  }

  /** Everything the list page needs in one call. */
  async listPage(q: ListPageQuery) {
    this.assertStage(q.stage);
    const pageSize = Math.min(Math.max(q.pageSize, 1), POST_PUBLIC_LIMITS.maxPageSize);
    const offset = (Math.max(q.page, 1) - 1) * pageSize;
    const search = q.q?.trim().slice(0, 80) || undefined;
    const now = this.clock.now();
    const [list, stageCounts, categories, popular, pinned, general] = await Promise.all([
      this.query.listPublished({ locale: q.locale, stage: q.stage, categoryCode: q.category, q: search, limit: pageSize, offset }),
      this.query.stageCounts(q.locale),
      this.query.categoryCounts(q.locale, q.stage),
      this.query.popular(q.locale, new Date(now.getTime() - POST_PUBLIC_LIMITS.popularDays * DAY), POST_PUBLIC_LIMITS.popular),
      this.query.pinnedForStage(q.locale, q.stage ?? 1),
      q.stage ? this.query.listPublished({ locale: q.locale, generalOnly: true, limit: POST_PUBLIC_LIMITS.general, offset: 0 }) : Promise.resolve({ items: [], total: 0 }),
    ]);
    return {
      items: list.items, total: list.total, page: Math.max(q.page, 1), pageSize,
      stageCounts: POST_STAGES.map((s) => ({ stage: s, count: stageCounts[s] ?? 0 })),
      categories, popular, startHere: pinned, general: general.items,
    };
  }

  suggest(locale: Locale, q: string): Promise<PostCard[]> {
    const term = q.trim().slice(0, 80);
    if (term.length < 2) return Promise.resolve([]);
    return this.query.listPublished({ locale, q: term, limit: POST_PUBLIC_LIMITS.suggestions, offset: 0 }).then((r) => r.items);
  }

  /** Homepage section: 6 stations, top 3 posts each. */
  async journey(locale: Locale) {
    const from = new Date(this.clock.now().getTime() - POST_PUBLIC_LIMITS.journeyDays * DAY);
    const counts = await this.query.stageCounts(locale);
    const stages = await Promise.all(POST_STAGES.map(async (stage) => ({
      stage,
      count: counts[stage] ?? 0,
      posts: counts[stage] ? await this.query.topForStage(locale, stage, from, POST_PUBLIC_LIMITS.journeyPerStage) : [],
    })));
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return { total, stages };
  }

  /**
   * Article page. `fromStage` = the station the reader came from (keeps "Ga tiếp theo" on their path).
   */
  async detail(slug: string, locale: Locale, fromStage?: number): Promise<PostDetail & { related: PostCard[]; next: (PostCard & { viaStage: number | null }) | null }> {
    this.assertStage(fromStage);
    const post = await this.query.detail(slug, locale);
    if (!post) throw new NotFoundError('post', slug);
    const linkedSlugs = documentPostSlugs(post.body).filter((s) => s !== slug).slice(0, 20);
    const stage = fromStage && post.stages.includes(fromStage) ? fromStage : post.stages[0];
    const from = new Date(this.clock.now().getTime() - POST_PUBLIC_LIMITS.journeyDays * DAY);
    const [linked, sameCategory, nextStage] = await Promise.all([
      linkedSlugs.length ? this.query.cardsBySlugs(linkedSlugs, locale) : Promise.resolve([]),
      this.query.listPublished({ locale, categoryCode: post.category.code, limit: POST_PUBLIC_LIMITS.related + 1, offset: 0 }),
      stage && stage < POST_STAGES.length ? this.query.topForStage(locale, stage + 1, from, 2) : Promise.resolve([]),
    ]);
    const related = sameCategory.items.filter((c) => c.id !== post.id).slice(0, POST_PUBLIC_LIMITS.related);
    const nextCard = nextStage.find((c) => c.id !== post.id);
    const fallback = related[0];
    const next = nextCard ? { ...nextCard, viaStage: stage! + 1 } : fallback ? { ...fallback, viaStage: null } : null;
    return {
      ...post,
      linkedPosts: linked.map((c) => ({ slug: c.slug, title: c.title, summary: c.summary, coverUrl: c.coverUrl, readingMinutes: c.readingMinutes })),
      related,
      next,
    };
  }

  cards(ids: string[], locale: Locale): Promise<PostCard[]> {
    const unique = [...new Set(ids)].slice(0, POST_PUBLIC_LIMITS.cardIds);
    return unique.length ? this.query.cardsByIds(unique, locale) : Promise.resolve([]);
  }

  forSchool(schoolId: string, locale: Locale): Promise<PostCard[]> {
    return this.query.forSchool(schoolId, locale, POST_PUBLIC_LIMITS.forSchool);
  }

  async feedback(postId: string, helpful: boolean, reason: string | undefined): Promise<void> {
    if (!(await this.query.publishedId(postId))) throw new NotFoundError('post', postId);
    const r = reason?.trim().slice(0, POST_PUBLIC_LIMITS.feedbackReason) || null;
    await this.query.addFeedback(postId, helpful, helpful ? null : r);
  }

  /* saved posts (students) */
  savedIds(userId: string): Promise<string[]> {
    return this.query.savedIds(userId);
  }

  async save(userId: string, postId: string): Promise<void> {
    if (!(await this.query.publishedId(postId))) throw new NotFoundError('post', postId);
    await this.query.save(userId, postId);
  }

  unsave(userId: string, postId: string): Promise<void> {
    return this.query.unsave(userId, postId);
  }
}
