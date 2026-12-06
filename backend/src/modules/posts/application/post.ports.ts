import { Locale, PostRevisionStatus, PostStatus } from '../../../shared/domain/constants/enums';
import { Paginated } from '../../../shared/application/paginated';
import { DocNode } from '../domain/post-document';
import { PostContent } from '../domain/post';

export const POST_REPOSITORY = Symbol('POST_REPOSITORY');
export const POST_QUERY = Symbol('POST_QUERY');

export interface PersonRef { id: string; name: string }

export interface PostRevisionRecord {
  status: PostRevisionStatus;
  content: PostContent;
  editorId: string | null;
  reviewNote: string | null;
  submittedAt: Date | null;
  scheduledAt: Date | null;
  updatedAt: Date;
}

/** What the CMS editor and the workflow use cases load. */
export interface PostAggregate {
  id: string;
  status: PostStatus;
  authorId: string;
  author: PersonRef;
  isPinned: boolean;
  reviewNote: string | null;
  submittedAt: Date | null;
  scheduledAt: Date | null;
  publishedAt: Date | null;
  reviewedAt: Date | null;
  contentUpdatedAt: Date;
  updatedAt: Date;
  content: PostContent;
  revision: PostRevisionRecord | null;
}

export interface PostStatePatch {
  status?: PostStatus;
  reviewNote?: string | null;
  submittedAt?: Date | null;
  reviewedById?: string | null;
  reviewedAt?: Date | null;
  scheduledAt?: Date | null;
  publishedAt?: Date | null;
  contentUpdatedAt?: Date;
}

export const POST_TABS = ['IN_REVIEW', 'DRAFT', 'RETURNED', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED'] as const;
export type PostTab = (typeof POST_TABS)[number];

export interface AdminPostFilter {
  tab: PostTab;
  q?: string;
  categoryId?: string;
  /** Admins only see their own posts. */
  authorId?: string;
  page: number;
  pageSize: number;
  statsFrom: Date;
}

export interface AdminPostListItem {
  id: string;
  slug: string;
  title: string;
  status: PostStatus;
  revisionStatus: PostRevisionStatus | null;
  categoryId: string;
  categoryName: string;
  author: PersonRef;
  stages: number[];
  locales: Locale[];
  isPinned: boolean;
  reviewNote: string | null;
  submittedAt: Date | null;
  scheduledAt: Date | null;
  publishedAt: Date | null;
  updatedAt: Date;
  views30d: number;
  leads30d: number;
  helpfulPct: number | null;
}

export interface PostRepository {
  findById(id: string): Promise<PostAggregate | null>;
  create(content: PostContent, authorId: string, state: PostStatePatch): Promise<string>;
  saveContent(id: string, content: PostContent): Promise<void>;
  setState(id: string, patch: PostStatePatch): Promise<void>;
  upsertRevision(id: string, r: Omit<PostRevisionRecord, 'updatedAt'>): Promise<void>;
  deleteRevision(id: string): Promise<void>;
  setPinned(id: string, pinned: boolean, at: Date): Promise<void>;
  softDelete(id: string): Promise<void>;
  slugTaken(slug: string, exceptId?: string): Promise<boolean>;
  /** Unknown / unpublished ids among the category and schools. */
  invalidRefs(categoryId: string, schoolIds: string[]): Promise<string[]>;
  list(f: AdminPostFilter): Promise<Paginated<AdminPostListItem>>;
  tabCounts(authorId?: string): Promise<Record<PostTab, number>>;
  /** Posts and revisions whose scheduled time has come. */
  dueScheduled(now: Date): Promise<{ posts: string[]; revisions: string[] }>;
  /** Published posts, for pickers (dossier guide post, internal links). */
  options(q: string | undefined, limit: number): Promise<{ id: string; slug: string; title: string }[]>;
}

export interface PostKpis {
  reads: number;
  readers: number;
  leads: number;
  leadsPer100Readers: number | null;
  onwardRate: number | null;
}

/* ───────── public read side ───────── */

export interface PostAuthorView { nickname: string; title: string | null; years: number | null; avatarUrl: string | null }

export interface PostCard {
  id: string;
  slug: string;
  title: string;
  summary: string;
  coverUrl: string | null;
  category: { code: string; name: string };
  stages: number[];
  author: PostAuthorView;
  readingMinutes: number;
  updatedAt: Date;
  isPinned: boolean;
}

export interface PostDetail extends PostCard {
  quickAnswers: string[];
  body: DocNode;
  publishedAt: Date | null;
  schoolIds: string[];
  /** Locales this post exists in (language switcher / hreflang). */
  locales: Locale[];
  linkedPosts: { slug: string; title: string; summary: string; coverUrl: string | null; readingMinutes: number }[];
}

export interface PublicListFilter {
  locale: Locale;
  stage?: number;
  categoryCode?: string;
  q?: string;
  /** Only posts without stage ("Kinh nghiệm chung"). */
  generalOnly?: boolean;
  limit: number;
  offset: number;
}

export interface PostQuery {
  listPublished(f: PublicListFilter): Promise<{ items: PostCard[]; total: number }>;
  stageCounts(locale: Locale): Promise<Record<number, number>>;
  categoryCounts(locale: Locale, stage?: number): Promise<{ code: string; name: string; count: number }[]>;
  popular(locale: Locale, from: Date, limit: number): Promise<PostCard[]>;
  pinnedForStage(locale: Locale, stage: number): Promise<PostCard | null>;
  /** Top posts of a stage: pinned first, then most read since `from`. */
  topForStage(locale: Locale, stage: number, from: Date, limit: number): Promise<PostCard[]>;
  detail(slug: string, locale: Locale): Promise<PostDetail | null>;
  cardsByIds(ids: string[], locale: Locale): Promise<PostCard[]>;
  cardsBySlugs(slugs: string[], locale: Locale): Promise<PostCard[]>;
  forSchool(schoolId: string, locale: Locale, limit: number): Promise<PostCard[]>;
  publishedId(id: string): Promise<boolean>;
  addFeedback(postId: string, helpful: boolean, reason: string | null): Promise<void>;
  savedIds(userId: string): Promise<string[]>;
  save(userId: string, postId: string): Promise<void>;
  unsave(userId: string, postId: string): Promise<void>;
  kpis(from: Date, authorId?: string): Promise<PostKpis>;
}
