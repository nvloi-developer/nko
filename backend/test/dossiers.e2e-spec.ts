/**
 * "Hồ sơ du học" e2e against a real Postgres with the base seed (SEED_DEMO_DATA=false): statuses, document
 * library and templates come from the seed. Storage calls are not exercised (no Supabase here).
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

const prisma = new PrismaClient();
const sign = (sub: string, email: string) =>
  new SignJWT({ email }).setProtectedHeader({ alg: 'HS256' }).setSubject(sub).setIssuer('https://e2e.supabase.co/auth/v1')
    .setAudience('authenticated').setExpirationTime('1h').sign(new TextEncoder().encode(SECRET));

describe('Dossiers (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let S: { Authorization: string };
  let A: { Authorization: string };
  let U: { Authorization: string };
  let adminId: string;
  let student: { id: string; email: string };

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
    adminId = ad.id;
    student = { id: st.id, email: st.email };
    await prisma.dossier.deleteMany({});
    await prisma.lead.deleteMany({});
    await prisma.emailOutbox.deleteMany({});
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  const statuses = async () => (await http.get('/api/v1/admin/dossier-statuses').set(A).expect(200)).body.data as { id: string; name: string; kind: string; requiresCall: boolean; isSetback: boolean; forVn: boolean; isHidden: boolean }[];

  it('manual lead: admin owns it, free status moves with required date / reason, contact log', async () => {
    const r = await http.post('/api/v1/admin/leads').set(A).send({ fullName: 'Nguyễn Văn Test', phone: '0912 000 111', email: student.email, track: 'STUDY_FROM_VN', studyLevel: 'BACHELOR', source: 'HOTLINE' }).expect(201);
    const id = r.body.data.id;
    const lead = (await http.get(`/api/v1/admin/leads/${id}`).set(A).expect(200)).body.data;
    expect(lead.assignee.id).toBe(adminId);
    expect(lead.consentedAt).toBeNull();
    await http.patch(`/api/v1/admin/leads/${id}/status`).set(A).send({ status: 'CONSIDERING' }).expect(400);
    await http.patch(`/api/v1/admin/leads/${id}/status`).set(A).send({ status: 'CONSIDERING', nextContactAt: '2026-12-20' }).expect(200);
    await http.patch(`/api/v1/admin/leads/${id}/status`).set(A).send({ status: 'LOST' }).expect(400);
    await http.patch(`/api/v1/admin/leads/${id}/status`).set(A).send({ status: 'CONSULTED' }).expect(200);
    await http.post(`/api/v1/admin/leads/${id}/activities`).set(A).send({ type: 'CALL', note: 'Đã gọi' }).expect(201);
    await http.patch(`/api/v1/admin/leads/${id}/assignee`).set(A).send({ assigneeId: null }).expect(403);
    const after = (await http.get(`/api/v1/admin/leads/${id}`).set(A).expect(200)).body.data;
    expect(after.status).toBe('CONSULTED');
    expect(after.activities.map((a: { type: string }) => a.type)).toEqual(expect.arrayContaining(['CREATED', 'STATUS_CHANGE', 'CALL']));
    const summary = (await http.get('/api/v1/admin/leads/summary').set(A).expect(200)).body.data;
    expect(summary.tabs.all).toBe(1);
  });

  it('web lead: unassigned → super only; assign → visible to the consultant', async () => {
    await http.post('/api/v1/public/leads').send({ fullName: 'Lê Web', phone: '0987 000 222', track: 'STUDY_FROM_VN', studyLevel: 'LANGUAGE', source: 'HOME_HERO', consent: true }).expect(201);
    const lead = await prisma.lead.findFirstOrThrow({ where: { phoneNormalized: '+84987000222' } });
    await http.get(`/api/v1/admin/leads/${lead.id}`).set(A).expect(404);
    const un = (await http.get('/api/v1/admin/leads?tab=unassigned').set(S).expect(200)).body;
    expect(un.data.map((l: { id: string }) => l.id)).toContain(lead.id);
    await http.patch(`/api/v1/admin/leads/${lead.id}/assignee`).set(S).send({ assigneeId: adminId }).expect(200);
    await http.get(`/api/v1/admin/leads/${lead.id}`).set(A).expect(200);
  });

  let dossierId: string;
  let version: number;

  it('Tạo hồ sơ: dossier starts at the first status, documents snapshot, lead leaves the list, account auto-linked', async () => {
    const lead = await prisma.lead.findFirstOrThrow({ where: { phoneNormalized: '+84912000111' } });
    const pv = (await http.get(`/api/v1/admin/dossiers/conversion-preview?leadId=${lead.id}&track=STUDY_FROM_VN&studyLevel=BACHELOR`).set(A).expect(200)).body.data;
    expect(pv.startStatus.name).toBe('Tạo hồ sơ đăng ký');
    expect(pv.documents).toBe(11);
    expect(pv.willLinkAccount).toBe(true);
    const r = await http.post('/api/v1/admin/dossiers').set(A).send({ leadId: lead.id, track: 'STUDY_FROM_VN', studyLevel: 'BACHELOR', intakeYear: 2027, intakeMonth: 'MARCH' }).expect(201);
    expect(r.body.data.code).toMatch(/^HS-\d{4}-\d{4}$/);
    dossierId = r.body.data.id;
    const d = (await http.get(`/api/v1/admin/dossiers/${dossierId}`).set(A).expect(200)).body.data;
    expect(d.documents).toHaveLength(11);
    expect(d.student.id).toBe(student.id);
    expect(d.assignee.id).toBe(adminId);
    version = d.version;
    const list = (await http.get('/api/v1/admin/leads').set(A).expect(200)).body;
    expect(list.data.map((l: { id: string }) => l.id)).not.toContain(lead.id);
    expect((await prisma.lead.findUniqueOrThrow({ where: { id: lead.id } })).status).toBe('CONVERTED');
    await http.post('/api/v1/admin/dossiers').set(A).send({ leadId: lead.id, track: 'STUDY_FROM_VN', studyLevel: 'BACHELOR' }).expect(409);
  });

  it('status change: call required, email queued with 5-minute delay, undo cancels it; back needs a reason', async () => {
    const all = (await statuses()).filter((s) => s.forVn && !s.isHidden);
    const second = all[1];
    const callStatus = all.find((s) => s.requiresCall)!;
    let r = await http.post(`/api/v1/admin/dossiers/${dossierId}/status`).set(A).send({ toStatusId: second.id, version }).expect(201);
    expect(r.body.data.email).toBe(true);
    version++;
    const queued = await prisma.emailOutbox.findFirstOrThrow({ where: { dossierId, status: 'PENDING' }, orderBy: { id: 'desc' } });
    expect(queued.sendAfter.getTime() - Date.now()).toBeGreaterThan(4 * 60_000);
    await http.post(`/api/v1/admin/dossiers/${dossierId}/status`).set(A).send({ toStatusId: callStatus.id, version }).expect(400);
    r = await http.post(`/api/v1/admin/dossiers/${dossierId}/status`).set(A).send({ toStatusId: callStatus.id, version, called: true, callNote: 'Học viên vui' }).expect(201);
    version++;
    await http.post(`/api/v1/admin/dossiers/${dossierId}/undo`).set(A).send({ eventId: r.body.data.eventId }).expect(201);
    version++;
    const d = (await http.get(`/api/v1/admin/dossiers/${dossierId}`).set(A).expect(200)).body.data;
    expect(d.statusId).toBe(second.id);
    const cancelled = await prisma.emailOutbox.count({ where: { eventId: BigInt(r.body.data.eventId), status: 'CANCELLED' } });
    expect(cancelled).toBe(1);
    await http.post(`/api/v1/admin/dossiers/${dossierId}/status`).set(A).send({ toStatusId: all[0].id, version }).expect(400);
    await http.post(`/api/v1/admin/dossiers/${dossierId}/status`).set(A).send({ toStatusId: all[3].id, version: version - 1 }).expect(409);
  });

  it('student sees status history but never internal notes or call notes', async () => {
    await http.post(`/api/v1/admin/dossiers/${dossierId}/notes`).set(A).send({ note: 'Nội bộ: bí mật' }).expect(201);
    const mine = (await http.get('/api/v1/public/me/dossiers').set(U).expect(200)).body.data;
    expect(mine.map((d: { id: string }) => d.id)).toContain(dossierId);
    const d = (await http.get(`/api/v1/public/me/dossiers/${dossierId}`).set(U).expect(200)).body.data;
    const json = JSON.stringify(d);
    expect(json).not.toContain('bí mật');
    expect(json).not.toContain('Học viên vui');
    expect(d.steps.length).toBeGreaterThan(10);
    await http.get(`/api/v1/public/me/dossiers/${dossierId}`).set(S).expect(404); // not their dossier
    await http.post(`/api/v1/public/me/dossiers/${dossierId}/documents/${d.documents[0].id}/upload-url`).set(U)
      .send({ fileName: 'a.pdf', contentType: 'application/pdf', size: 1000 }).expect(400); // consent first
  });

  it('setback → linked dossier copies approved documents and paid flag; old one closes as failed', async () => {
    const all = (await statuses()).filter((s) => s.forVn && !s.isHidden);
    const rejected = all.find((s) => s.isSetback)!;
    const d0 = (await http.get(`/api/v1/admin/dossiers/${dossierId}`).set(A).expect(200)).body.data;
    await http.post(`/api/v1/admin/dossiers/${dossierId}/documents/${d0.documents[0].id}/review`).set(A).send({ approve: true }).expect(201);
    await http.post(`/api/v1/admin/dossiers/${dossierId}/documents/${d0.documents[1].id}/review`).set(A).send({ approve: false }).expect(400);
    const v = (await http.get(`/api/v1/admin/dossiers/${dossierId}`).set(A)).body.data.version;
    await http.post(`/api/v1/admin/dossiers/${dossierId}/relink`).set(A).send({ keepPaid: true }).expect(409);
    await http.post(`/api/v1/admin/dossiers/${dossierId}/status`).set(A).send({ toStatusId: rejected.id, version: v, called: true, callNote: 'Báo kết quả' }).expect(201);
    const r = await http.post(`/api/v1/admin/dossiers/${dossierId}/relink`).set(A).send({ keepPaid: false, intakeYear: 2027, intakeMonth: 'SEPTEMBER' }).expect(201);
    const old = (await http.get(`/api/v1/admin/dossiers/${dossierId}`).set(A)).body.data;
    expect(old.closedAt).not.toBeNull();
    expect(old.next.id).toBe(r.body.data.id);
    const neu = (await http.get(`/api/v1/admin/dossiers/${r.body.data.id}`).set(A)).body.data;
    expect(neu.previous.id).toBe(dossierId);
    expect(neu.statusId).toBe(all[0].id);
    expect(neu.documents.filter((x: { status: string }) => x.status === 'APPROVED')).toHaveLength(1);
    await http.post(`/api/v1/admin/dossiers/${dossierId}/status`).set(A).send({ toStatusId: all[2].id, version: old.version }).expect(409); // closed
    dossierId = r.body.data.id;
  });

  it('flags, withdraw, reassign (super only), handover', async () => {
    await http.post(`/api/v1/admin/dossiers/${dossierId}/flags`).set(A).send({ flag: 'NEED_MORE', on: true }).expect(201);
    const sum = (await http.get('/api/v1/admin/dossiers/summary').set(A).expect(200)).body.data;
    expect(sum.tabs.need).toBe(1);
    await http.patch(`/api/v1/admin/dossiers/${dossierId}/assignee`).set(A).send({ assigneeId: adminId }).expect(403);
    const sa = await prisma.profile.findFirstOrThrow({ where: { role: 'super_admin' } });
    const r = await http.post('/api/v1/admin/sales/handover').set(S).send({ fromId: adminId, toId: sa.id }).expect(201);
    expect(r.body.data.dossiers).toBe(1);
    await http.get(`/api/v1/admin/dossiers/${dossierId}`).set(A).expect(404);
    await http.post(`/api/v1/admin/dossiers/${dossierId}/withdraw`).set(S).send({ reason: 'Lý do tài chính' }).expect(201);
    const sum2 = (await http.get('/api/v1/admin/dossiers/summary').set(S).expect(200)).body.data;
    expect(sum2.tabs.closed).toBeGreaterThanOrEqual(2);
  });

  it('status config: super only, keeps a success and a failed end, used statuses cannot be deleted', async () => {
    const all = await statuses();
    const success = all.find((s) => s.kind === 'SUCCESS_END')!;
    await http.patch(`/api/v1/admin/dossier-statuses/${success.id}`).set(A).send({ name: 'x' }).expect(403);
    await http.patch(`/api/v1/admin/dossier-statuses/${success.id}`).set(S).send({ kind: 'NORMAL' }).expect(400);
    await http.delete(`/api/v1/admin/dossier-statuses/${all[0].id}`).set(S).expect(409);
    const created = await http.post('/api/v1/admin/dossier-statuses').set(S).send({ name: 'Bước thử', phase: 'D' }).expect(201);
    await http.delete(`/api/v1/admin/dossier-statuses/${created.body.data.id}`).set(S).expect(204);
    await http.get('/api/v1/admin/sales/dashboard').set(A).expect(403);
    const dash = (await http.get('/api/v1/admin/sales/dashboard?range=month').set(S).expect(200)).body.data;
    expect(dash.kpis.withdrawn).toBeGreaterThanOrEqual(1);
    expect(dash.funnel).toHaveLength(5);
  });
});
