import type { Locale } from '@/shared/config/i18n';

/** Mirrors backend modules/posts/application/post.ports.ts (public read side). */
export interface PostAuthor { nickname: string; title: string | null; years: number | null; avatarUrl: string | null }

export interface PostCard {
  id: string;
  slug: string;
  title: string;
  summary: string;
  coverUrl: string | null;
  category: { code: string; name: string };
  /** First = primary. Empty = Kinh nghiệm chung. */
  stages: number[];
  author: PostAuthor;
  readingMinutes: number;
  updatedAt: string;
  isPinned: boolean;
}

/** Tiptap / ProseMirror JSON (already whitelisted by the backend). */
export interface DocNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
}

export interface LinkedPost { slug: string; title: string; summary: string; coverUrl: string | null; readingMinutes: number }

export interface PostDetail extends PostCard {
  quickAnswers: string[];
  body: DocNode;
  publishedAt: string | null;
  schoolIds: string[];
  locales: Locale[];
  linkedPosts: LinkedPost[];
  related: PostCard[];
  next: (PostCard & { viaStage: number | null }) | null;
}

export interface StageCount { stage: number; count: number }
export interface CategoryCount { code: string; name: string; count: number }

export interface PostListPage {
  items: PostCard[];
  total: number;
  page: number;
  pageSize: number;
  stageCounts: StageCount[];
  categories: CategoryCount[];
  popular: PostCard[];
  startHere: PostCard | null;
  general: PostCard[];
}

export interface PostJourney {
  total: number;
  stages: { stage: number; count: number; posts: PostCard[] }[];
}
