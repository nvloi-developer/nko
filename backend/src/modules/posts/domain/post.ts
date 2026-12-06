import { DEFAULT_LOCALE, Locale, POST_STAGES, PostRevisionStatus, PostStatus } from '../../../shared/domain/constants/enums';
import { ValidationError } from '../../../shared/domain/domain-error';
import { DocNode, documentText, readingMinutes, sanitizePostDocument } from './post-document';

export const POST_LIMITS = {
  title: 160,
  /** Shown as a hint in the CMS: Google shows ~70 characters. */
  titleSeo: 70,
  summary: 300,
  summarySeo: 160,
  quickAnswers: 3,
  quickAnswer: 200,
  slug: 120,
  relatedSchools: 10,
} as const;

export interface PostTranslationInput {
  locale: Locale;
  title: string;
  summary: string;
  quickAnswers: string[];
  body: unknown;
}

/** Everything an author edits. `stages[0]` is the primary stage; [] = "Kinh nghiệm chung". */
export interface PostContent {
  slug: string;
  categoryId: string;
  coverUrl: string | null;
  stages: number[];
  schoolIds: string[];
  translations: PostTranslation[];
}

export interface PostTranslation {
  locale: Locale;
  title: string;
  summary: string;
  quickAnswers: string[];
  body: DocNode;
  readingMinutes: number;
}

export type PostContentInput = Omit<PostContent, 'translations'> & { translations: PostTranslationInput[] };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** "Hồ sơ xin visa D-4" → "ho-so-xin-visa-d-4" (Vietnamese marks stripped, đ → d). */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, POST_LIMITS.slug)
    .replace(/-+$/g, '');
}

const emptyDoc = (d: DocNode) => !documentText(d) && !(d.content ?? []).some((n) => n.type !== 'paragraph');

/**
 * Normalises editor input. Drafts may be incomplete (only a VI title is needed to save);
 * `assertReadyToPublish` adds the rules for sending to review / publishing.
 */
export function normalizePostContent(input: PostContentInput): PostContent {
  const errors: string[] = [];
  const translations: PostTranslation[] = [];
  for (const t of input.translations) {
    const title = (t.title ?? '').trim();
    if (!title && t.locale !== DEFAULT_LOCALE) continue; // empty KO/EN tab = no translation
    if (title.length > POST_LIMITS.title) errors.push(`${t.locale}: title too long`);
    const summary = (t.summary ?? '').trim();
    if (summary.length > POST_LIMITS.summary) errors.push(`${t.locale}: summary too long`);
    const quickAnswers = (t.quickAnswers ?? []).map((q) => q.trim()).filter(Boolean);
    if (quickAnswers.length > POST_LIMITS.quickAnswers) errors.push(`${t.locale}: at most ${POST_LIMITS.quickAnswers} quick answers`);
    if (quickAnswers.some((q) => q.length > POST_LIMITS.quickAnswer)) errors.push(`${t.locale}: quick answer too long`);
    const body = sanitizePostDocument(t.body ?? { type: 'doc', content: [] });
    translations.push({ locale: t.locale, title, summary, quickAnswers, body, readingMinutes: readingMinutes(body) });
  }
  if (new Set(translations.map((t) => t.locale)).size !== translations.length) errors.push('Duplicate language');
  const vi = translations.find((t) => t.locale === DEFAULT_LOCALE);
  if (!vi?.title) errors.push('Vietnamese title is required');

  const stages = [...new Set(input.stages ?? [])];
  if (stages.some((s) => !(POST_STAGES as readonly number[]).includes(s))) errors.push('Unknown journey stage');
  const schoolIds = [...new Set(input.schoolIds ?? [])];
  if (schoolIds.length > POST_LIMITS.relatedSchools) errors.push(`At most ${POST_LIMITS.relatedSchools} related schools`);

  const slug = (input.slug ?? '').trim() ? slugify(input.slug) : slugify(vi?.title ?? '');
  if (!SLUG.test(slug)) errors.push('Invalid link (slug)');
  if (errors.length) throw new ValidationError('Invalid post', errors);
  return { slug, categoryId: input.categoryId, coverUrl: input.coverUrl?.trim() || null, stages, schoolIds, translations };
}

/** Extra rules before review or publishing: every present language needs title, summary and body. */
export function assertReadyToPublish(c: PostContent): void {
  const errors: string[] = [];
  for (const t of c.translations) {
    if (!t.title) errors.push(`${t.locale}: title is required`);
    if (!t.summary) errors.push(`${t.locale}: summary is required`);
    if (emptyDoc(t.body)) errors.push(`${t.locale}: content is empty`);
  }
  if (errors.length) throw new ValidationError('Post is not ready', errors);
}

/** Status shown in the CMS tabs: an open revision of a published post wins over PUBLISHED. */
export type WorkflowState = PostStatus | `REVISION_${PostRevisionStatus}`;
