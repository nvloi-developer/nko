/**
 * e2e against a real Postgres (migrated + base seed): `SEED_DEMO_DATA=false npm run seed`, then `DATABASE_URL=... npm run test:e2e`.
 * Tokens are signed with SUPABASE_JWT_SECRET (HS256 path of the verifier) — no Supabase needed.
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DiscoveryService, Reflector } from '@nestjs/core';
import { SignJWT } from 'jose';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';

const SECRET = 'e2e-secret-e2e-secret-e2e-secret-123';
process.env.SUPABASE_URL = 'https://e2e.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'e2e';
process.env.SUPABASE_JWT_SECRET = SECRET;
process.env.REVALIDATE_SECRET = 'e2e-revalidate';
process.env.FRONTEND_URL = 'http://127.0.0.1:9'; // revalidate calls fail fast and are only logged

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { IS_PUBLIC_KEY, PERMISSION_KEY, SUPER_ADMIN_ONLY_KEY, ADMIN_AUTHENTICATED_KEY } from '../src/shared/presentation/decorators/auth.decorators';

const prisma = new PrismaClient();
const sign = (sub: string, email: string) =>
  new SignJWT({ email }).setProtectedHeader({ alg: 'HS256' }).setSubject(sub).setIssuer('https://e2e.supabase.co/auth/v1')
    .setAudience('authenticated').setExpirationTime('1h').sign(new TextEncoder().encode(SECRET));

describe('NKO API (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let superToken: string;
  let adminToken: string;
  let studentToken: string;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    configureApp(app, { CORS_ORIGINS: 'http://localhost:3000' });
    await app.init();
    http = request(app.getHttpServer());
    const byRole = async (role: 'super_admin' | 'admin' | 'student') => {
      const p = await prisma.profile.findFirstOrThrow({ where: { role } });
      return sign(p.id, p.email);
    };
    superToken = await byRole('super_admin');
    adminToken = await byRole('admin');
    studentToken = await byRole('student');
    await prisma.leadInterest.deleteMany({});
    await prisma.lead.deleteMany({});
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('every admin route declares a permission, super-admin-only or admin-authenticated (fail closed)', () => {
    const discovery = app.get(DiscoveryService);
    const reflector = app.get(Reflector);
    const missing: string[] = [];
    for (const wrapper of discovery.getControllers()) {
      const ctrl = wrapper.metatype as { prototype: Record<string, unknown> } & ((...a: unknown[]) => unknown);
      if (!ctrl) continue;
      const path = Reflect.getMetadata('path', ctrl) as string;
      if (!path?.startsWith('admin')) continue;
      for (const key of Object.getOwnPropertyNames(ctrl.prototype)) {
        const handler = ctrl.prototype[key] as (...a: unknown[]) => unknown;
        if (key === 'constructor' || typeof handler !== 'function' || !Reflect.getMetadata('method', handler) && Reflect.getMetadata('method', handler) !== 0) continue;
        const has = [PERMISSION_KEY, SUPER_ADMIN_ONLY_KEY, ADMIN_AUTHENTICATED_KEY, IS_PUBLIC_KEY].some((k) => reflector.getAllAndOverride(k, [handler, ctrl]));
        if (!has) missing.push(`${path}.${key}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('GET featured returns 6 schools in featured order', async () => {
    const r = await http.get('/api/v1/public/schools/featured?locale=en').expect(200);
    expect(r.body.data).toHaveLength(6);
    expect(r.body.data[0].name).toContain('[Sample]');
  });

  it('search: filters AND across groups, sort, pagination meta', async () => {
    const filters = (await http.get('/api/v1/public/school-filters').expect(200)).body.data;
    const seoul = filters.regions.find((r: { key: string }) => r.key === 'SEOUL').id;
    const r = await http.get(`/api/v1/public/schools?regionIds=${seoul}&topTiers=TOP1&sort=TUITION_ASC&pageSize=2`).expect(200);
    expect(r.body.meta.total).toBe(3);
    expect(r.body.data).toHaveLength(2);
    expect(r.body.data.every((s: { topTier: string }) => s.topTier === 'TOP1')).toBe(true);
    const page2 = await http.get(`/api/v1/public/schools?regionIds=${seoul}&topTiers=TOP1&sort=TUITION_ASC&pageSize=2&page=2`).expect(200);
    expect(page2.body.data).toHaveLength(1);
  });

  it('search: TOPIK exact match + postgraduate level must match the same program', async () => {
    const r = await http.get('/api/v1/public/schools?levels=POSTGRADUATE&topikLevels=0').expect(200);
    // only schools with a MASTER/DOCTOR program requiring exactly TOPIK 0 (English-taught)
    const slugs = r.body.data.map((s: { slug: string }) => s.slug).sort();
    expect(slugs).toEqual(['mau-korea-university', 'mau-pusan-national']);
  });

  it('search: keyword in Korean and tuition band', async () => {
    const k = await http.get(`/api/v1/public/schools?keyword=${encodeURIComponent('연세')}`).expect(200);
    expect(k.body.data[0].slug).toBe('mau-yonsei');
    const t = await http.get('/api/v1/public/schools?tuitionRanges=UNDER_5M&levels=BACHELOR').expect(200);
    expect(t.body.meta.total).toBeGreaterThan(0);
  });

  it('rejects unknown sort values', async () => {
    await http.get('/api/v1/public/schools?sort=DROP_TABLE').expect(400);
  });

  it('detail includes programs, scholarships and up to 3 similar schools; compare keeps order', async () => {
    const d = await http.get('/api/v1/public/schools/mau-hanyang?locale=ko').expect(200);
    expect(d.body.data.programs.length).toBeGreaterThan(0);
    expect(d.body.data.similarSchools.length).toBeLessThanOrEqual(3);
    await http.get('/api/v1/public/schools/khong-ton-tai').expect(404);
    const c = await http.get('/api/v1/public/schools/compare?slugs=mau-hanyang,mau-yonsei').expect(200);
    expect(c.body.data.map((x: { school: { slug: string } }) => x.school.slug)).toEqual(['mau-hanyang', 'mau-yonsei']);
    await http.get('/api/v1/public/schools/compare?slugs=mau-hanyang').expect(400);
  });

  it('service packages by track', async () => {
    const r = await http.get('/api/v1/public/service-packages?track=MAJOR_IN_KR').expect(200);
    expect(r.body.data.map((p: { code: string }) => p.code)).toEqual(['KR_BASIC', 'KR_FULL', 'KR_PREMIUM']);
  });

  it('leads: create, merge within 7 days, concurrent submits produce one lead', async () => {
    const body = { fullName: 'Trần Thử', phone: '0987 654 321', track: 'STUDY_FROM_VN', studyLevel: 'BACHELOR', source: 'HOME_HERO', consent: true };
    const first = await http.post('/api/v1/public/leads').send(body).expect(201);
    expect(first.body.data).toEqual({ ok: true, merged: false });
    const second = await http.post('/api/v1/public/leads').send({ ...body, phone: '+84987654321' }).expect(201);
    expect(second.body.data.merged).toBe(true);

    const parallel = { ...body, phone: '0911222333' };
    await Promise.all([http.post('/api/v1/public/leads').send(parallel), http.post('/api/v1/public/leads').send(parallel)]);
    expect(await prisma.lead.count({ where: { phoneNormalized: '+84911222333' } })).toBe(1);
    await http.post('/api/v1/public/leads').send({ ...body, consent: false }).expect(400);
  });

  it('admin catalog lists (regions, majors) resolve their use cases', async () => {
    const auth = { Authorization: `Bearer ${adminToken}` };
    const regions = await http.get('/api/v1/admin/regions').set(auth).expect(200);
    expect(regions.body.data.length).toBeGreaterThan(0);
    const majors = await http.get('/api/v1/admin/majors').set(auth).expect(200);
    await http.get(`/api/v1/admin/majors/${majors.body.data[0].id}`).set(auth).expect(200);
  });

  it('admin: 401 without token, 403 for students and for missing permissions, ok with permission', async () => {
    await http.get('/api/v1/admin/leads').expect(401);
    await http.get('/api/v1/admin/leads').set('Authorization', `Bearer ${studentToken}`).expect(403);
    await http.get('/api/v1/admin/audit-logs').set('Authorization', `Bearer ${adminToken}`).expect(403); // not granted to demo admin
    await http.get('/api/v1/admin/admins').set('Authorization', `Bearer ${adminToken}`).expect(403); // super admin only
    // web leads are unassigned: only super_admin sees them until they are given to a consultant
    const mine = await http.get('/api/v1/admin/leads').set('Authorization', `Bearer ${adminToken}`).expect(200);
    expect(mine.body.meta.total).toBe(0);
    const leads = await http.get('/api/v1/admin/leads').set('Authorization', `Bearer ${superToken}`).expect(200);
    expect(leads.body.meta.total).toBe(2);
    const merged = leads.body.data.find((l: { phone: string }) => l.phone === '+84987654321');
    expect(merged.interestCount).toBe(2);
  });

  it('admin: lead status flow + audit log in the same transaction', async () => {
    const lead = await prisma.lead.findFirstOrThrow({ where: { phoneNormalized: '+84911222333' } });
    const auth = { Authorization: `Bearer ${superToken}` };
    await http.patch(`/api/v1/admin/leads/${lead.id}/status`).set({ Authorization: `Bearer ${adminToken}` }).send({ status: 'CONTACTING' }).expect(404); // not assigned to them
    await http.patch(`/api/v1/admin/leads/${lead.id}/status`).set(auth).send({ status: 'CONVERTED' }).expect(400);
    await http.patch(`/api/v1/admin/leads/${lead.id}/status`).set(auth).send({ status: 'CONTACTING' }).expect(200);
    const log = await prisma.auditLog.findFirst({ where: { resource: 'lead', resourceId: lead.id, action: 'STATUS_CHANGE' } });
    expect(log).not.toBeNull();
  });

  it('admin: export xlsx', async () => {
    const r = await http.get('/api/v1/admin/leads/export').set('Authorization', `Bearer ${superToken}`)
      .buffer(true).parse((res, cb) => { const chunks: Buffer[] = []; res.on('data', (c: Buffer) => chunks.push(c)); res.on('end', () => cb(null, Buffer.concat(chunks))); })
      .expect(200);
    expect(r.headers['content-type']).toContain('spreadsheetml');
    expect((r.body as Buffer).subarray(0, 2).toString()).toBe('PK'); // zip container
  });

  it('super admin: permission change is effective on the next request', async () => {
    const admin = await prisma.profile.findFirstOrThrow({ where: { role: 'admin' } });
    const before = await prisma.userPermission.findMany({ where: { userId: admin.id } });
    await http.put(`/api/v1/admin/admins/${admin.id}/permissions`).set('Authorization', `Bearer ${superToken}`)
      .send({ permissions: ['audit_log:read', 'lead:export'] }).expect(200);
    await http.get('/api/v1/admin/audit-logs').set('Authorization', `Bearer ${adminToken}`).expect(200);
    await http.get('/api/v1/admin/schools').set('Authorization', `Bearer ${adminToken}`).expect(403);
    await http.put(`/api/v1/admin/admins/${admin.id}/permissions`).set('Authorization', `Bearer ${superToken}`)
      .send({ permissions: before.map((p) => p.permissionCode) }).expect(200);
    const me = await http.get('/api/v1/admin/auth/me').set('Authorization', `Bearer ${superToken}`).expect(200);
    expect(me.body.data.isSuperAdmin).toBe(true);
  });

  it('me + favorites merge (idempotent)', async () => {
    const auth = { Authorization: `Bearer ${studentToken}` };
    const ids = (await http.get('/api/v1/public/schools/featured').expect(200)).body.data.slice(0, 2).map((s: { id: string }) => s.id);
    const merged = await http.post('/api/v1/public/me/favorite-schools/merge').set(auth).send({ schoolIds: [...ids, ids[0]] }).expect(201);
    expect(merged.body.data).toHaveLength(2);
    await http.put(`/api/v1/public/me/favorite-schools/${ids[0]}`).set(auth).expect(204);
    const list = await http.get('/api/v1/public/me/favorite-schools').set(auth).expect(200);
    expect(list.body.data).toHaveLength(2);
    const me = await http.patch('/api/v1/public/me').set(auth).send({ phone: '0912345678' }).expect(200);
    expect(me.body.data.phone).toBe('0912345678');
  });

  it('admin school CRUD writes all tables and audit atomically; invalid data is rejected', async () => {
    const auth = { Authorization: `Bearer ${superToken}` };
    const region = await prisma.region.findFirstOrThrow({ where: { code: 'BUSAN' } });
    const body = {
      slug: 'e2e-test-school', koreanName: '테스트대학교', regionId: region.id, hasDormitory: false, isFeatured: false, status: 'DRAFT',
      translations: [{ locale: 'vi', name: 'Trường thử', highlights: ['A'] }],
      programs: [{ level: 'LANGUAGE', tuitionAmount: 1000000, tuitionPeriod: 'PER_TERM', topikMin: 0, intakes: ['MARCH'], instructionLanguage: 'KOREAN', isActive: true, sortOrder: 0, translations: [{ locale: 'vi', name: 'Tiếng' }] }],
      scholarships: [], media: [],
    };
    const created = await http.post('/api/v1/admin/schools').set(auth).send(body).expect(201);
    const id = created.body.data.id;
    const prog = await prisma.schoolProgram.findFirstOrThrow({ where: { schoolId: id } });
    expect(prog.annualTuitionKrw).toBe(4_000_000); // generated column
    await http.post('/api/v1/admin/schools').set(auth).send(body).expect(409); // slug unique
    await http.post('/api/v1/admin/schools').set(auth).send({ ...body, slug: 'e2e-bad', programs: [{ ...body.programs[0], level: 'BACHELOR' }] }).expect(400);
    expect(await prisma.school.count({ where: { slug: 'e2e-bad' } })).toBe(0);
    await http.delete(`/api/v1/admin/schools/${id}`).set(auth).expect(204);
    expect(await prisma.auditLog.count({ where: { resource: 'school', resourceId: id } })).toBe(2);
  });
});
