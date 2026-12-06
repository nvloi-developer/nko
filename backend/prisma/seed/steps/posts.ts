/**
 * Cẩm nang: 4 post types (always) + demo posts by staff authors, author bylines, guide posts per dossier status,
 * reads (POST_VIEW), "hữu ích?" answers and leads from posts. Demo posts use "5eed…" ids and are replaced each run.
 */
import { AnalyticsEventType, Prisma } from '@prisma/client';
import { readingMinutes, sanitizePostDocument, DocNode } from '../../../src/modules/posts/domain/post-document';
import { POST_CATEGORIES, SEED_POSTS, SeedPost, SeedPostLocale, Block, STATUS_GUIDE_POSTS } from '../data/posts';
import { log, NOW, prisma } from '../lib/context';
import { chance, createRng, DAY_MS, int, pick, Rng, seedUuid, SEED_UUID_PREFIX } from '../lib/random';
import { SeededAccounts, SeededUser } from './accounts';
import { SchoolRef } from './activity';

export async function seedPostCategories(): Promise<void> {
  for (const [i, c] of POST_CATEGORIES.entries()) {
    const row = await prisma.postCategory.upsert({ where: { code: c.code }, create: { code: c.code, sortOrder: i + 1 }, update: {} });
    // keep names the super_admin may have renamed; only fill missing locales
    for (const locale of ['vi', 'ko', 'en'] as const) {
      await prisma.postCategoryTranslation.upsert({ where: { categoryId_locale: { categoryId: row.id, locale } }, create: { categoryId: row.id, locale, name: c[locale] }, update: {} });
    }
  }
  log(`post categories: ${POST_CATEGORIES.length}`);
}

const text = (t: string): DocNode => ({ type: 'text', text: t });
const para = (t: string): DocNode => ({ type: 'paragraph', content: [text(t)] });

function toDoc(blocks: Block[], schools: SchoolRef[], r: Rng): DocNode {
  const content: DocNode[] = blocks.map((b): DocNode => {
    switch (b[0]) {
      case 'h': return { type: 'heading', attrs: { level: 2 }, content: [text(b[1])] };
      case 'p': return para(b[1]);
      case 'ul': case 'ol':
        return { type: b[0] === 'ul' ? 'bulletList' : 'orderedList', content: b[1].map((t) => ({ type: 'listItem', content: [para(t)] })) };
      case 'tip': return { type: 'nkoTip', attrs: { text: b[1] } };
      case 'quote': return { type: 'blockquote', content: [para(b[1])] };
      case 'check': return { type: 'nkoChecklist', attrs: { title: b[1], items: b[2].map(([label, hint]) => ({ label, hint: hint ?? '' })) } };
      case 'cost': return { type: 'nkoCost', attrs: { title: b[1], note: b[2], rows: b[3].map(([label, krw]) => ({ label, krw })) } };
      case 'faq': return { type: 'nkoFaq', attrs: { items: b[1].map(([q, a]) => ({ q, a })) } };
      case 'sch': return { type: 'nkoScholarship', attrs: { ...b[1], url: '' } };
      case 'schools': return { type: 'nkoSchools', attrs: { schoolIds: pickSchools(schools, b[1], r).map((s) => s.id) } };
      case 'link':
        return { type: 'paragraph', content: [text(b[1]), { type: 'text', text: b[2], marks: [{ type: 'link', attrs: { href: `/cam-nang/${b[3]}` } }] }] };
    }
  });
  return sanitizePostDocument({ type: 'doc', content });
}

function pickSchools(schools: SchoolRef[], n: number, r: Rng): SchoolRef[] {
  const pool = schools.filter((s) => s.isFeatured || s.tier);
  const src = pool.length >= n ? pool : schools;
  const out = new Set<SchoolRef>();
  while (out.size < Math.min(n, src.length)) out.add(pick(r, src));
  return [...out];
}

const AUTHOR_PROFILES: Record<string, { nickname: string; title: string; years: number }> = {
  super: { nickname: 'Ban biên tập NKO', title: 'Giám đốc tư vấn', years: 12 },
  demo: { nickname: 'Anh Nam', title: 'Tư vấn viên', years: 4 },
  ha: { nickname: 'Cô Hà', title: 'Tư vấn viên du học', years: 8 },
  huy: { nickname: 'Thầy Huy', title: 'Chuyên viên visa', years: 6 },
  mai: { nickname: 'Chị Mai', title: 'Biên tập nội dung', years: 5 },
};

export async function seedPosts(acc: SeededAccounts, schools: SchoolRef[]): Promise<void> {
  const r = createRng(61);
  const byEmail = (local: string) => [...acc.consultants, ...acc.contentEditors].find((u) => u.email.startsWith(`${local}@`)) ?? null;
  const authors: Record<SeedPost['author'], SeededUser | null> = {
    super: acc.superAdmin, demo: acc.demoAdmin, ha: byEmail('tuvan.ha'), huy: byEmail('tuvan.huy'), mai: byEmail('noidung.mai'),
  };
  const fallback = acc.superAdmin ?? acc.demoAdmin;
  if (!fallback) return log('posts: skipped (no admin account)');

  for (const [key, u] of Object.entries(authors)) {
    if (!u) continue;
    const p = AUTHOR_PROFILES[key];
    await prisma.profile.update({ where: { id: u.id }, data: { nickname: p.nickname, authorTitle: p.title, yearsExperience: p.years } });
  }

  await prisma.$executeRawUnsafe(`DELETE FROM posts WHERE id::text LIKE '${SEED_UUID_PREFIX}%'`);
  const cats = new Map((await prisma.postCategory.findMany({ select: { id: true, code: true } })).map((c) => [c.code, c.id]));
  const ids = new Map<string, string>();
  const published: { id: string; slug: string; pop: number; at: Date }[] = [];

  for (const p of SEED_POSTS) {
    const id = seedUuid('post', p.slug);
    ids.set(p.slug, id);
    const author = authors[p.author] ?? fallback;
    const state = p.state ?? 'PUBLISHED';
    const created = new Date(NOW.getTime() - (p.daysAgo + 2) * DAY_MS);
    const at = new Date(NOW.getTime() - p.daysAgo * DAY_MS);
    const locales = (['vi', 'ko', 'en'] as const).filter((l) => p[l]);
    const translations = locales.map((l) => {
      const t = p[l] as SeedPostLocale;
      const body = toDoc(t.body, schools, r);
      return { locale: l, title: t.title, summary: t.summary, quickAnswers: t.quick, body: body as unknown as Prisma.InputJsonValue, readingMinutes: Math.max(readingMinutes(body), 3) };
    });
    const isLive = state === 'PUBLISHED';
    await prisma.post.create({
      data: {
        id, slug: p.slug, categoryId: cats.get(p.category)!, authorId: author.id, status: state,
        isPinned: !!p.pinned, pinnedAt: p.pinned ? at : null,
        submittedAt: state === 'DRAFT' ? null : at,
        reviewedById: isLive || state === 'RETURNED' || state === 'SCHEDULED' ? acc.superAdmin?.id ?? null : null,
        reviewedAt: isLive || state === 'RETURNED' || state === 'SCHEDULED' ? at : null,
        reviewNote: state === 'RETURNED' ? 'Bài còn ngắn: thêm phần cấu trúc đề và 1 bảng lịch thi trong năm nhé.' : null,
        scheduledAt: state === 'SCHEDULED' ? new Date(NOW.getTime() + 2 * DAY_MS) : null,
        publishedAt: isLive ? at : null,
        contentUpdatedAt: at, createdAt: created,
        translations: { create: translations },
        stages: { create: p.stages.map((stage, k) => ({ stage, isPrimary: k === 0 })) },
      },
    });
    if (p.schools) {
      const doc = translations[0].body as unknown as DocNode;
      const cardIds = (doc.content ?? []).filter((n) => n.type === 'nkoSchools').flatMap((n) => (n.attrs?.schoolIds as string[]) ?? []);
      const unique = [...new Set(cardIds)].slice(0, 10);
      if (unique.length) await prisma.postSchool.createMany({ data: unique.map((schoolId, k) => ({ postId: id, schoolId, sortOrder: k })) });
    }
    if (isLive) published.push({ id, slug: p.slug, pop: p.pop, at });
  }

  // A live post with a revision waiting for review (edit of a published post).
  const revised = SEED_POSTS.find((p) => p.slug === 'tuan-dau-tien-o-han');
  const revisedAuthor = revised && (authors[revised.author] ?? fallback);
  if (revised && revisedAuthor) {
    const row = await prisma.post.findUniqueOrThrow({ where: { id: ids.get(revised.slug)! }, include: { translations: true, stages: true, schools: true } });
    const content = {
      slug: row.slug, categoryId: row.categoryId, coverUrl: row.coverUrl,
      stages: [...row.stages].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)).map((s) => s.stage),
      schoolIds: row.schools.map((s) => s.schoolId),
      translations: row.translations.map((t) => ({ ...t, title: t.locale === 'vi' ? 'Tuần đầu tiên ở Hàn: 8 việc cần làm ngay (cập nhật)' : t.title })),
    };
    await prisma.postRevision.create({ data: { postId: row.id, status: 'IN_REVIEW', data: content as unknown as Prisma.InputJsonValue, editorId: revisedAuthor.id, submittedAt: new Date(NOW.getTime() - 3 * 3_600_000) } });
  }

  // Guide post per dossier status (only the seeded statuses, only where nothing is set yet).
  let guides = 0;
  for (const [n, slug] of STATUS_GUIDE_POSTS) {
    const res = await prisma.dossierStatus.updateMany({ where: { id: seedUuid('status', n), guidePostId: null }, data: { guidePostId: ids.get(slug) } });
    guides += res.count;
  }

  await seedPostActivity(r, acc, published);
  log(`posts: ${SEED_POSTS.length} (${published.length} published), status guides: ${guides}`);
}

/** Reads over 60 days (more for popular posts), onward clicks, feedback, saves, leads from posts. */
async function seedPostActivity(r: Rng, acc: SeededAccounts, posts: { id: string; slug: string; pop: number; at: Date }[]): Promise<void> {
  if (!posts.length) return;
  await prisma.$executeRawUnsafe(`DELETE FROM analytics_events WHERE session_id::text LIKE '${SEED_UUID_PREFIX}%' AND (type = 'POST_VIEW' OR path LIKE '/cam-nang%')`);
  const rows: Prisma.AnalyticsEventCreateManyInput[] = [];
  let session = 0;
  for (const p of posts) {
    const ageDays = Math.max(1, Math.floor((NOW.getTime() - p.at.getTime()) / DAY_MS));
    const reads = Math.round(p.pop * ageDays * (1.5 + r()));
    for (let k = 0; k < reads; k++) {
      const t = new Date(p.at.getTime() + r() * (NOW.getTime() - p.at.getTime()));
      const sessionId = seedUuid('post-session', session++);
      const visitorId = seedUuid('post-visitor', int(r, 1, Math.max(50, reads * 0.8)), p.slug);
      const base = { visitorId, sessionId, locale: 'vi' as const, deviceType: chance(r, 0.7) ? 'mobile' : 'desktop', schoolId: null, metadata: Prisma.DbNull };
      rows.push({ ...base, type: AnalyticsEventType.PAGE_VIEW, path: `/cam-nang/${p.slug}`, createdAt: t, referrerHost: pick(r, ['www.google.com', 'www.google.com', 'm.facebook.com', 'zalo.me', null]) });
      rows.push({ ...base, type: AnalyticsEventType.POST_VIEW, path: `/cam-nang/${p.slug}`, postId: p.id, createdAt: t, referrerHost: null });
      if (chance(r, 0.42)) {
        const next = pick(r, posts);
        rows.push({ ...base, type: AnalyticsEventType.PAGE_VIEW, path: `/cam-nang/${next.slug}`, createdAt: new Date(t.getTime() + int(r, 60, 400) * 1000), referrerHost: null });
      }
    }
  }
  for (let k = 0; k < rows.length; k += 5000) await prisma.analyticsEvent.createMany({ data: rows.slice(k, k + 5000) });

  const feedback: Prisma.PostFeedbackCreateManyInput[] = [];
  for (const p of posts) {
    const n = int(r, 4, 6 + p.pop * 3);
    for (let k = 0; k < n; k++) {
      const helpful = chance(r, 0.82);
      feedback.push({ postId: p.id, helpful, reason: helpful ? null : pick(r, ['Thiếu thông tin chi phí', 'Muốn có ví dụ cụ thể hơn', 'Thông tin chưa cập nhật', null]), createdAt: new Date(p.at.getTime() + r() * (NOW.getTime() - p.at.getTime())) });
    }
  }
  await prisma.postFeedback.createMany({ data: feedback });

  // saved posts for a few students
  const savers = acc.students.slice(0, 25);
  const saves = savers.flatMap((u) => [...new Set(Array.from({ length: int(r, 1, 3) }, () => pick(r, posts).id))].map((postId) => ({ userId: u.id, postId })));
  if (acc.demoStudent) saves.push(...posts.slice(0, 2).map((p) => ({ userId: acc.demoStudent!.id, postId: p.id })));
  await prisma.savedPost.createMany({ data: saves, skipDuplicates: true });

  // leads that came from articles: add a BLOG_POST interest to some demo web leads (cascade-deleted with them)
  const leads = await prisma.$queryRawUnsafe<{ id: string; created_at: Date; locale: string }[]>(
    `SELECT id, created_at, locale FROM leads WHERE id::text LIKE '${SEED_UUID_PREFIX}%' AND created_at >= now() - interval '55 days' ORDER BY created_at DESC LIMIT 40`);
  const interests: Prisma.LeadInterestCreateManyInput[] = leads.filter(() => chance(r, 0.6)).map((l, k) => ({
    id: seedUuid('post-interest', k), leadId: l.id, source: 'BLOG_POST', postId: pick(r, posts).id, locale: l.locale as 'vi', createdAt: l.created_at,
  }));
  if (interests.length) await prisma.leadInterest.createMany({ data: interests, skipDuplicates: true });
  log(`post activity: ${rows.length} events, ${feedback.length} feedback, ${saves.length} saves, ${interests.length} leads from posts`);
}
