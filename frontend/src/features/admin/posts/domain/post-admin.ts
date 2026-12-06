import type { Locale } from '@/shared/config/i18n';
import type { PostRevisionStatus, PostStatus } from '@/shared/constants/enums';
import { byLocale, toRows, missingLocales } from '@/features/admin/shared/domain/translations';
import type { DocNode } from '@/features/posts/domain/post.types';

/* ───────── API shapes (GET /admin/posts…) ───────── */

export const POST_TABS = ['IN_REVIEW', 'DRAFT', 'RETURNED', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED'] as const;
export type PostTab = (typeof POST_TABS)[number];
export const isPostTab = (v: unknown): v is PostTab => typeof v === 'string' && (POST_TABS as readonly string[]).includes(v);

export interface PersonRef { id: string; name: string }

export interface AdminPostListItem {
  id: string; slug: string; title: string; status: PostStatus; revisionStatus: PostRevisionStatus | null;
  categoryId: string; categoryName: string; author: PersonRef; stages: number[]; locales: Locale[]; isPinned: boolean;
  reviewNote: string | null; submittedAt: string | null; scheduledAt: string | null; publishedAt: string | null; updatedAt: string;
  views30d: number; leads30d: number; helpfulPct: number | null;
}

export interface PostKpis { reads: number; readers: number; leads: number; leadsPer100Readers: number | null; onwardRate: number | null }

export interface AdminPostPage {
  data: AdminPostListItem[];
  meta: { page: number; pageSize: number; total: number };
  counts: Record<PostTab, number>;
  kpis: PostKpis | null;
}

export interface PostTranslation { locale: Locale; title: string; summary: string; quickAnswers: string[]; body: DocNode; readingMinutes?: number }
export interface PostContent { slug: string; categoryId: string; coverUrl: string | null; stages: number[]; schoolIds: string[]; translations: PostTranslation[] }

export interface AdminPost {
  id: string; status: PostStatus; authorId: string; author: PersonRef; isPinned: boolean; reviewNote: string | null;
  submittedAt: string | null; scheduledAt: string | null; publishedAt: string | null; reviewedAt: string | null; updatedAt: string;
  content: PostContent;
  revision: { status: PostRevisionStatus; content: PostContent; editorId: string | null; reviewNote: string | null; submittedAt: string | null; scheduledAt: string | null; updatedAt: string } | null;
}

export interface PostCategory { id: string; code: string; sortOrder: number; postCount: number; translations: { locale: Locale; name: string }[] }
export interface CategoryOverview { categories: PostCategory[]; stages: { stage: number; count: number }[]; general: number }
export interface AuthorProfile { fullName: string; nickname: string | null; authorTitle: string | null; yearsExperience: number | null; avatarUrl: string | null }

export const categoryName = (c: Pick<PostCategory, 'translations' | 'code'>, locale: Locale = 'vi') =>
  c.translations.find((t) => t.locale === locale)?.name ?? c.translations.find((t) => t.locale === 'vi')?.name ?? c.code;

/* ───────── workflow state shown in the CMS ───────── */

/** What the author is working on: an open revision of a live post wins over PUBLISHED. */
export type EditState = PostStatus | `REVISION_${PostRevisionStatus}`;

export function editState(p: Pick<AdminPost, 'status' | 'revision'> | Pick<AdminPostListItem, 'status' | 'revisionStatus'>): EditState {
  const rev = 'revision' in p ? p.revision?.status : p.revisionStatus;
  return p.status === 'PUBLISHED' && rev ? `REVISION_${rev}` : p.status;
}

/** Badge text key + tone for a list row / editor header. */
export function statusBadge(s: EditState): { key: PostStatus; tone: string } {
  const base = (s.startsWith('REVISION_') ? s.slice(9) : s) as PostStatus;
  const tone: Record<PostStatus, string> = { PUBLISHED: 'b-ok', IN_REVIEW: 'b-warn', DRAFT: '', SCHEDULED: 'b-info', RETURNED: 'b-danger', ARCHIVED: '' };
  return { key: base, tone: tone[base] };
}

/** The content the editor opens: the open revision when there is one, else the post itself. */
export const workingContent = (p: AdminPost): PostContent => p.revision?.content ?? p.content;
export const workingNote = (p: AdminPost): string | null => (p.revision ? p.revision.reviewNote : p.reviewNote);

/* ───────── editor form ───────── */

export interface TranslationForm { title: string; summary: string; quickAnswers: [string, string, string]; body: DocNode }
export interface PostForm {
  slug: string; categoryId: string; coverUrl: string | null; stages: number[]; schoolIds: string[];
  tr: Record<Locale, TranslationForm>;
}

export const EMPTY_DOC: DocNode = { type: 'doc', content: [{ type: 'paragraph' }] };
const emptyTr = (): TranslationForm => ({ title: '', summary: '', quickAnswers: ['', '', ''], body: EMPTY_DOC });

export function toForm(c: PostContent | null, defaultCategoryId = ''): PostForm {
  const tr = byLocale<TranslationForm>(
    (c?.translations ?? []).map((t) => ({
      locale: t.locale, title: t.title, summary: t.summary, body: t.body ?? EMPTY_DOC,
      quickAnswers: [t.quickAnswers[0] ?? '', t.quickAnswers[1] ?? '', t.quickAnswers[2] ?? ''] as [string, string, string],
    })),
    emptyTr,
  );
  return { slug: c?.slug ?? '', categoryId: c?.categoryId ?? defaultCategoryId, coverUrl: c?.coverUrl ?? null, stages: c?.stages ?? [], schoolIds: c?.schoolIds ?? [], tr };
}

export const trFilled = (t: TranslationForm) => t.title.trim().length > 0;
export const missingTranslations = (f: PostForm) => missingLocales(f.tr, trFilled);

export type SaveIntent = 'draft' | 'submit' | 'publish' | 'schedule';
export interface SavePostPayload {
  intent: SaveIntent; scheduledAt?: string; slug: string; categoryId: string; coverUrl: string | null; stages: number[]; schoolIds: string[];
  translations: { locale: Locale; title: string; summary: string; quickAnswers: string[]; body: DocNode }[];
}

export function toPayload(f: PostForm, intent: SaveIntent, scheduledAt?: Date): SavePostPayload {
  return {
    intent, scheduledAt: scheduledAt?.toISOString(),
    slug: f.slug.trim(), categoryId: f.categoryId, coverUrl: f.coverUrl, stages: f.stages, schoolIds: f.schoolIds,
    translations: toRows(f.tr, trFilled).map((t) => ({
      locale: t.locale, title: t.title.trim(), summary: t.summary.trim(), body: t.body,
      quickAnswers: t.quickAnswers.map((q) => q.trim()).filter(Boolean),
    })),
  };
}

/** Toggle a stage; the first ticked stays primary. */
export function toggleStage(stages: number[], s: number): number[] {
  return stages.includes(s) ? stages.filter((x) => x !== s) : [...stages, s];
}
export const makePrimary = (stages: number[], s: number): number[] => [s, ...stages.filter((x) => x !== s)];

/** Same rule as the backend (`slugify`): Vietnamese marks stripped, đ → d. */
export function slugify(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120).replace(/-+$/g, '');
}

/** Client-side checks before "Gửi duyệt" / "Đăng": every filled language needs title, summary, body. */
export function readyErrors(f: PostForm): { locale: Locale; field: 'title' | 'summary' | 'body' }[] {
  const out: { locale: Locale; field: 'title' | 'summary' | 'body' }[] = [];
  for (const [locale, t] of Object.entries(f.tr) as [Locale, TranslationForm][]) {
    if (locale !== 'vi' && !trFilled(t)) continue;
    if (!t.title.trim()) out.push({ locale, field: 'title' });
    if (!t.summary.trim()) out.push({ locale, field: 'summary' });
    if (docEmpty(t.body)) out.push({ locale, field: 'body' });
  }
  return out;
}

export function docEmpty(d: DocNode | undefined): boolean {
  const walk = (n: DocNode): boolean => {
    if (n.type === 'text') return !(n.text ?? '').trim();
    if (n.type !== 'doc' && n.type !== 'paragraph' && n.type !== 'heading' && !['bulletList', 'orderedList', 'listItem', 'blockquote'].includes(n.type)) return false; // atoms, tables
    return (n.content ?? []).every(walk);
  };
  return !d || walk(d);
}

/** `<input type="datetime-local">` value in the browser's time zone. */
export function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Same rules as the API (post-workflow.ts): admins can't touch what waits for review; archived posts are read-only. */
export function isLocked(p: Pick<AdminPost, 'status' | 'revision'>, isSuper: boolean): 'archived' | 'inReview' | null {
  if (p.status === 'ARCHIVED') return 'archived';
  if (isSuper) return null;
  if (p.status === 'PUBLISHED') return p.revision?.status === 'IN_REVIEW' ? 'inReview' : null;
  return p.status === 'IN_REVIEW' || p.status === 'SCHEDULED' ? 'inReview' : null;
}

/** Something is waiting for the super_admin's decision (post or revision). */
export const awaitingReview = (p: Pick<AdminPost, 'status' | 'revision'>) => p.status === 'IN_REVIEW' || p.revision?.status === 'IN_REVIEW';
