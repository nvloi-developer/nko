import { Prisma } from '@prisma/client';
import { Locale } from '../../../shared/domain/constants/enums';
import { DocNode } from '../domain/post-document';
import { PostContent } from '../domain/post';

export const contentInclude = {
  translations: true,
  stages: true,
  schools: { orderBy: { sortOrder: 'asc' as const } },
} satisfies Prisma.PostInclude;

type ContentRow = Prisma.PostGetPayload<{ include: typeof contentInclude }>;

/** Primary stage first, then the rest in stage order. */
export const orderedStages = (stages: { stage: number; isPrimary: boolean }[]): number[] =>
  [...stages].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.stage - b.stage).map((s) => s.stage);

export function rowToContent(r: ContentRow): PostContent {
  return {
    slug: r.slug,
    categoryId: r.categoryId,
    coverUrl: r.coverUrl,
    stages: orderedStages(r.stages),
    schoolIds: r.schools.map((s) => s.schoolId),
    translations: r.translations.map((t) => ({
      locale: t.locale as Locale, title: t.title, summary: t.summary, quickAnswers: t.quickAnswers, body: t.body as unknown as DocNode, readingMinutes: t.readingMinutes,
    })),
  };
}

/** Revision JSON ↔ PostContent (stored as-is; validated again when applied). */
export const contentToJson = (c: PostContent): Prisma.InputJsonValue => c as unknown as Prisma.InputJsonValue;
export const jsonToContent = (j: Prisma.JsonValue): PostContent => j as unknown as PostContent;
