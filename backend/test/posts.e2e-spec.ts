/**
 * "Cẩm nang" e2e against a real Postgres with the base seed (post types come from the seed).
 * Flow: admin writes → super reviews → website reads → edit of a live post goes through a revision.
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SignJWT } from 'jose';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';

const SECRET = 'e2e-secret-e2e-secret-e2e-secret-123';
process.env.SUPABASE_URL = 'https://e2e.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'e2e';
process.env.SUPABASE_JWT_SECRET = SECRET;
process.env.REVALIDATE_SECRET = 'e2e-revalidate';
process.env.FRONTEND_URL = 'http://127.0.0.1:9';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { ScheduledPostsWorker } from '../src/modules/posts/infrastructure/scheduled-posts.worker';

const prisma = new PrismaClient();
const sign = (sub: string, email: string) =>
  new SignJWT({ email }).setProtectedHeader({ alg: 'HS256' }).setSubject(sub).setIssuer('https://e2e.supabase.co/auth/v1')
    .setAudience('authenticated').setExpirationTime('1h').sign(new TextEncoder().encode(SECRET));

const doc = (text: string, extra: object[] = []) => ({
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Mở đầu' }] },
    { type: 'paragraph', content: [{ type: 'text', text }, { type: 'text', text: ' link', marks: [{ type: 'link', attrs: { href: '/truong' } }] }] },
    ...extra,
  ],
});

describe('Posts (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let S: { Authorization: string };
  let A: { Authorization: string };
  let U: { Authorization: string };
  let categoryId: string;
  let schoolId: string;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    configureApp(app, { CORS_ORIGINS: 'http://localhost:3000' });
    await app.init();
    http = request(app.getHttpServer());
    const p = async (role: 'super_admin' | 'admin' | 'student') => prisma.profile.findFirstOrThrow({ where: { role }, orderBy: { createdAt: 'asc' } });
    const [sa, ad, st] = [await p('super_admin'), await p('admin'), await p('student')];
    S = { Authorization: `Bearer ${await sign(sa.id, sa.email)}` };
    A = { Authorization: `Bearer ${await sign(ad.id, ad.email)}` };
    U = { Authorization: `Bearer ${await sign(st.id, st.email)}` };
    await prisma.post.deleteMany({});
    categoryId = (await prisma.postCategory.findUniqueOrThrow({ where: { code: 'guide' } })).id;
    schoolId = (await prisma.school.findFirstOrThrow({ where: { status: 'PUBLISHED', deletedAt: null } })).id;
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  const body = (over: Record<string, unknown> = {}) => ({
    intent: 'submit', categoryId, stages: [2, 1], schoolIds: [schoolId],
    translations: [
      { locale: 'vi', title: 'Checklist hồ sơ du học Hàn', summary: 'Tóm tắt', quickAnswers: ['Ý 1'], body: doc('Nội dung bài viết đủ dài.', [{ type: 'nkoSchools', attrs: { schoolIds: [schoolId] } }]) },
      { locale: 'en', title: '', summary: '', quickAnswers: [], body: { type: 'doc', content: [] } },
    ],
    ...over,
  });

  it('admin submits → only super reviews; website shows it after approval', async () => {
    const bad = body();
    (bad.translations[0] as { body: object }).body = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] }] }] };
    await http.post('/api/v1/admin/posts').set(A).send(bad).expect(400);
    await http.post('/api/v1/admin/posts').set(A).send({ ...body(), translations: [{ locale: 'vi', title: 'x', summary: '', quickAnswers: [], body: { type: 'doc', content: [{ type: 'script' }] } }] }).expect(400);
    const id = (await http.post('/api/v1/admin/posts').set(A).send(body()).expect(201)).body.data.id;
    const got = (await http.get(`/api/v1/admin/posts/${id}`).set(A).expect(200)).body.data;
    expect(got.status).toBe('IN_REVIEW');
    expect(got.content.slug).toBe('checklist-ho-so-du-hoc-han');
    expect(got.content.translations.map((t: { locale: string }) => t.locale)).toEqual(['vi']); // empty EN dropped
    await http.post('/api/v1/admin/posts').set(A).send(body({ intent: 'publish' })).expect(403);
    await http.post(`/api/v1/admin/posts/${id}/approve`).set(A).expect(403);
    await http.get('/api/v1/public/posts/checklist-ho-so-du-hoc-han').expect(404);

    await http.post(`/api/v1/admin/posts/${id}/return`).set(S).send({ note: '' }).expect(400);
    await http.post(`/api/v1/admin/posts/${id}/approve`).set(S).expect(201);
    const page = (await http.get('/api/v1/public/posts?stage=2').expect(200)).body.data;
    expect(page.items.map((p: { slug: string }) => p.slug)).toContain('checklist-ho-so-du-hoc-han');
    expect(page.stageCounts.find((s: { stage: number }) => s.stage === 2).count).toBe(1);
    const detail = (await http.get('/api/v1/public/posts/checklist-ho-so-du-hoc-han?from=1').expect(200)).body.data;
    expect(detail.stages).toEqual([2, 1]);
    // no fallback: EN reader does not see a VI-only post
    await http.get('/api/v1/public/posts/checklist-ho-so-du-hoc-han').set('x-locale', 'en').expect(404);
    const forSchool = (await http.get(`/api/v1/public/schools/${schoolId}/posts`).expect(200)).body.data;
    expect(forSchool).toHaveLength(1);
    await http.post(`/api/v1/public/posts/${id}/feedback`).send({ helpful: false, reason: 'Thiếu chi phí' }).expect(204);
    await http.put(`/api/v1/public/me/saved-posts/${id}`).set(U).expect(204);
    expect((await http.get('/api/v1/public/me/saved-posts/ids').set(U).expect(200)).body.data).toEqual([id]);
  });

  it('editing a live post creates a revision; old version stays live until approved', async () => {
    const id = (await prisma.post.findFirstOrThrow({ where: { slug: 'checklist-ho-so-du-hoc-han' } })).id;
    const edited = body();
    (edited.translations[0] as { title: string }).title = 'Checklist hồ sơ (bản mới)';
    await http.put(`/api/v1/admin/posts/${id}`).set(A).send({ ...edited, slug: 'checklist-ho-so-du-hoc-han' }).expect(200);
    const live = (await http.get('/api/v1/public/posts/checklist-ho-so-du-hoc-han').expect(200)).body.data;
    expect(live.title).toBe('Checklist hồ sơ du học Hàn');
    const list = (await http.get('/api/v1/admin/posts?tab=IN_REVIEW').set(S).expect(200)).body;
    expect(list.data.map((p: { id: string }) => p.id)).toContain(id);
    expect(list.counts.IN_REVIEW).toBe(1);
    await http.post(`/api/v1/admin/posts/${id}/approve`).set(S).expect(201);
    expect((await http.get('/api/v1/public/posts/checklist-ho-so-du-hoc-han').expect(200)).body.data.title).toBe('Checklist hồ sơ (bản mới)');
  });

  it('super schedules → worker publishes when due; journey + pin + archive', async () => {
    const id = (await http.post('/api/v1/admin/posts').set(S).send(body({ intent: 'draft', slug: 'bai-hen-gio', stages: [] })).expect(201)).body.data.id;
    const at = new Date(Date.now() + 3_600_000).toISOString();
    await http.post(`/api/v1/admin/posts/${id}/schedule`).set(S).send({ at: new Date(Date.now() - 1000).toISOString() }).expect(400);
    await http.post(`/api/v1/admin/posts/${id}/schedule`).set(S).send({ at }).expect(201);
    await prisma.post.update({ where: { id }, data: { scheduledAt: new Date(Date.now() - 1000) } });
    expect(await app.get(ScheduledPostsWorker).tick()).toBe(1);
    expect((await prisma.post.findUniqueOrThrow({ where: { id } })).status).toBe('PUBLISHED');

    const journey = (await http.get('/api/v1/public/posts/journey').expect(200)).body.data;
    expect(journey.stages).toHaveLength(6);
    const listPage = (await http.get('/api/v1/public/posts?stage=1').expect(200)).body.data;
    expect(listPage.general.map((p: { slug: string }) => p.slug)).toContain('bai-hen-gio');

    await http.patch(`/api/v1/admin/posts/${id}/pin`).set(A).send({ pinned: true }).expect(403);
    await http.post(`/api/v1/admin/posts/${id}/archive`).set(S).expect(201);
    await http.get('/api/v1/public/posts/bai-hen-gio').expect(404);
  });

  it('admin sees only own posts; author profile; categories super only', async () => {
    const list = (await http.get('/api/v1/admin/posts?tab=ARCHIVED').set(A).expect(200)).body;
    expect(list.data).toHaveLength(0);
    expect(list.kpis).toBeNull();
    const prof = (await http.patch('/api/v1/admin/author-profile').set(A).send({ nickname: 'Cô Test', authorTitle: 'Tư vấn viên', yearsExperience: 3, avatarUrl: null }).expect(200)).body.data;
    expect(prof.nickname).toBe('Cô Test');
    await http.get('/api/v1/admin/post-categories/overview').set(A).expect(403);
    const ov = (await http.get('/api/v1/admin/post-categories/overview').set(S).expect(200)).body.data;
    expect(ov.categories.length).toBeGreaterThanOrEqual(4);
    await http.delete(`/api/v1/admin/post-categories/${categoryId}`).set(S).expect(409);
  });
});
