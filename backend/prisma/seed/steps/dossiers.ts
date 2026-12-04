/**
 * Demo dossiers for the CONVERTED seed leads: each walks the configured status list like a real file would
 * (calls, emails, documents, flags, a few rejections / refused visas / withdrawals), so every CMS screen and
 * the dashboard have something to show. Rows use "5eed" ids and are replaced on each run (leads cascade).
 */
import { DossierDocumentStatus, DossierEventType, IntakeMonth, Prisma } from '@prisma/client';
import { formatDossierCode } from '../../../src/modules/dossiers/domain/dossier';
import { nextStatus, StatusDef, trackStatuses } from '../../../src/modules/dossiers/domain/status-flow';
import { log, NOW, prisma } from '../lib/context';
import { chance, createRng, DAY_MS, int, pick, seedUuid, SEED_UUID_PREFIX, weighted } from '../lib/random';
import { SAMPLE_SCAN_PATH } from './dossier-config';
import type { SeededAccounts } from './accounts';
import type { SchoolRef } from './activity';

const HOUR = 3_600_000;
const CALL_NOTES = ['Đã gọi báo học viên, học viên xác nhận đã hiểu các bước tiếp theo.', 'Gọi cho phụ huynh, gia đình rất vui, hỏi lịch đóng học phí.', 'Học viên hỏi thêm về ký túc xá, đã giải thích.'];
const NOTES = ['Học viên muốn ở ký túc xá, nhắc khi có kết quả.', 'Phụ huynh hay gọi buổi tối, ưu tiên liên hệ sau 19h.', 'Cần dịch lại học bạ năm lớp 11, bản cũ thiếu dấu.', 'Đã hẹn nộp bản gốc thứ 7 tại văn phòng.'];
const MAJORS = ['Quản trị kinh doanh', 'Truyền thông', 'Kỹ thuật máy tính', 'Kinh tế', 'Ngôn ngữ Hàn', 'Du lịch – Khách sạn', 'Thiết kế', 'Cơ khí'];
const WITHDRAW = ['Đổi kế hoạch, không đi du học', 'Chuyển sang trung tâm khác', 'Lý do tài chính', 'Lý do sức khoẻ / gia đình'];
const FIX = ['Ảnh bị mờ, chụp lại rõ 4 góc giúp NKO nhé.', 'Thiếu trang 2, bạn chụp bổ sung nhé.', 'Bản dịch chưa có dấu công chứng.'];
const MONTHS: IntakeMonth[] = ['MARCH', 'JUNE', 'SEPTEMBER', 'DECEMBER'];

export async function seedDossiers(acc: SeededAccounts, schools: SchoolRef[]) {
  const r = createRng(41);
  const statuses: StatusDef[] = await prisma.dossierStatus.findMany({ orderBy: { sortOrder: 'asc' } });
  if (!statuses.length) return log('dossiers: skipped (no statuses)');
  const seedIds = await prisma.$queryRawUnsafe<{ id: string }[]>(`SELECT id FROM leads WHERE status = 'CONVERTED' AND id::text LIKE '${SEED_UUID_PREFIX}%'`);
  const leads = await prisma.lead.findMany({
    where: { id: { in: seedIds.map((x) => x.id) } },
    orderBy: { createdAt: 'asc' },
    select: { id: true, fullName: true, phone: true, phoneNormalized: true, email: true, track: true, studyLevel: true, source: true, assigneeId: true, userId: true, updatedAt: true },
  });
  const rules = await prisma.documentRequirementRule.findMany({ include: { documentType: { select: { sortOrder: true } } } });
  const demoTarget = acc.demoStudent ? leads.filter((l) => l.track === 'STUDY_FROM_VN').at(-3) : undefined;

  const dossiers: Prisma.DossierCreateManyInput[] = [];
  const events: Prisma.DossierEventCreateManyInput[] = [];
  const docs: Prisma.DossierDocumentCreateManyInput[] = [];
  const files: Prisma.DossierFileCreateManyInput[] = [];
  const leadUpdates: { id: string; at: Date }[] = [];
  const leadActs: Prisma.LeadActivityCreateManyInput[] = [];

  for (const [i, lead] of leads.entries()) {
    const id = seedUuid('dossier', i);
    const createdAt = new Date(Math.min(lead.updatedAt.getTime() + int(r, 4, 72) * HOUR, NOW.getTime() - 26 * HOUR));
    const list = trackStatuses(statuses, lead.track);
    const actor = lead.assigneeId;
    const isDemo = lead === demoTarget;
    const email = isDemo ? acc.demoStudent!.email : lead.email;
    const year = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric' }).format(createdAt));
    const [{ last }] = await prisma.$queryRaw<{ last: number }[]>`
      INSERT INTO dossier_code_counters (year, last) VALUES (${year}, 1)
      ON CONFLICT (year) DO UPDATE SET last = dossier_code_counters.last + 1 RETURNING last`;
    const ev = (type: DossierEventType, at: Date, x: Partial<Prisma.DossierEventCreateManyInput> = {}) => events.push({ dossierId: id, actorId: actor, type, createdAt: at, ...x });

    // Walk the main path; alternatives and failures decided at the branch points.
    let cur = list[0];
    let at = createdAt;
    let paid = cur.marksPaid;
    let closedAt: Date | null = null;
    let withdrawnAt: Date | null = null;
    let withdrawnReason: string | null = null;
    const reached: StatusDef[] = [cur];
    ev('CREATED', at, { toStatusId: cur.id, meta: { documents: 0 } });
    if (cur.emailEnabled && email) ev('EMAIL', new Date(at.getTime() + 5 * 60_000), { actorId: null, note: `[NKO] Hồ sơ ${formatDossierCode(year, last)}: ${cur.name}` });
    const pace = int(r, 2, 7); // days per step for this file
    const stopAt = isDemo ? 13 : 99; // demo student's dossier waits at the results step
    while (!closedAt && reached.length < stopAt) {
      let next = nextStatus(list, cur);
      if (!next) break;
      const t = new Date(at.getTime() + (pace * DAY_MS) * (0.4 + r() * 1.2));
      if (t > NOW) break;
      if (!isDemo && chance(r, 0.012)) {
        withdrawnAt = t; withdrawnReason = pick(r, WITHDRAW); closedAt = t;
        ev('WITHDRAWN', t, { note: withdrawnReason });
        break;
      }
      // branch points: accepted / conditional / rejected, visa granted / refused
      if (next.branchGroup) {
        const group = list.filter((s) => s.branchGroup === next!.branchGroup);
        const setback = group.find((s) => s.isSetback);
        const alt = group.find((s) => !s.isSetback && s.id !== next!.id);
        next = weighted(r, [[next, 85], ...(alt ? [[alt, 8] as const] : []), ...(setback ? [[setback, 7] as const] : [])]);
      }
      if (next.requiresCall) ev('CALL', t, { toStatusId: next.id, note: pick(r, CALL_NOTES), isInternal: true });
      ev('STATUS_CHANGE', t, { fromStatusId: cur.id, toStatusId: next.id, meta: { backward: false, paidBefore: paid, closed: next.kind !== 'NORMAL' } });
      if (next.emailEnabled && email) ev('EMAIL', new Date(t.getTime() + 5 * 60_000), { actorId: null, note: `[NKO] Hồ sơ ${formatDossierCode(year, last)}: ${next.name}` });
      if (next.marksPaid) paid = true;
      cur = next;
      at = t;
      reached.push(cur);
      if (cur.kind !== 'NORMAL') closedAt = t;
      if (cur.isSetback) {
        const failAt = new Date(t.getTime() + int(r, 1, 6) * DAY_MS);
        const fail = list.find((s) => s.kind === 'FAIL_END');
        if (fail && failAt < NOW) {
          ev('STATUS_CHANGE', failAt, { fromStatusId: cur.id, toStatusId: fail.id, note: 'Học viên không làm lại hồ sơ', meta: { backward: false, paidBefore: paid, closed: true } });
          cur = fail; at = failAt; closedAt = failAt; reached.push(fail);
        }
        break;
      }
    }

    const open = !closedAt;
    const phase = cur.phase;
    const needMore = open && (phase === 'B' || phase === 'C') && chance(r, 0.3);
    const onHold = open && !needMore && chance(r, 0.05);
    if (needMore) ev('FLAG', new Date(at.getTime() + HOUR), { meta: { flag: 'NEED_MORE', on: true } });
    if (onHold) ev('FLAG', new Date(at.getTime() + HOUR), { note: 'Gia đình xin hoãn 1 tháng', meta: { flag: 'ON_HOLD', on: true } });
    if (chance(r, 0.35)) ev('NOTE', new Date(at.getTime() + 2 * HOUR), { note: pick(r, NOTES), isInternal: true });

    // Documents: snapshot of the matrix, statuses follow how far the file got.
    const set = rules.filter((x) => x.track === lead.track && x.studyLevel === lead.studyLevel).sort((a, b) => a.documentType.sortOrder - b.documentType.sortOrder);
    const scanStage = phase === 'B' || (phase === 'A' && reached.length > 1);
    let fixUsed = false;
    for (const [k, rule] of set.entries()) {
      const docId = seedUuid('dossier-doc', i, k);
      let st: DossierDocumentStatus = 'APPROVED';
      if (phase === 'A') st = 'MISSING';
      else if (scanStage) st = weighted<DossierDocumentStatus>(r, [['APPROVED', 40], ['SUBMITTED', 30], ['MISSING', 22], ['NEEDS_FIX', 8]]);
      if (needMore && !fixUsed && st !== 'MISSING') { st = 'NEEDS_FIX'; fixUsed = true; }
      if (rule.requirement === 'OPTIONAL' && chance(r, 0.4)) st = 'MISSING';
      docs.push({ id: docId, dossierId: id, documentTypeId: rule.documentTypeId, requirement: rule.requirement, status: st, sortOrder: k, feedback: st === 'NEEDS_FIX' ? pick(r, FIX) : null, reviewedAt: st === 'APPROVED' || st === 'NEEDS_FIX' ? at : null, createdAt });
      if (st !== 'MISSING') {
        files.push({ id: seedUuid('dossier-file', i, k), documentId: docId, storagePath: SAMPLE_SCAN_PATH, fileName: `giay-to-${k + 1}.pdf`, mimeType: 'application/pdf', sizeBytes: 182_000 + k * 1_000, uploadedById: chance(r, 0.8) ? (isDemo ? acc.demoStudent!.id : (lead.userId ?? actor)) : actor, byStudent: chance(r, 0.8), createdAt: new Date(createdAt.getTime() + (k + 1) * 3 * HOUR) });
      }
    }

    const school = pick(r, schools);
    const intakeYear = new Date(createdAt.getTime() + 150 * DAY_MS).getUTCFullYear();
    dossiers.push({
      id, code: formatDossierCode(year, last), leadId: lead.id, studentId: isDemo ? acc.demoStudent!.id : lead.userId, fullName: lead.fullName, phone: lead.phone,
      phoneNormalized: lead.phoneNormalized, email, source: lead.source, track: lead.track, studyLevel: lead.studyLevel,
      schoolId: reached.length > 3 || chance(r, 0.6) ? school.id : null, major: lead.studyLevel === 'LANGUAGE' ? 'Khoá tiếng Hàn' : pick(r, MAJORS),
      intakeYear, intakeMonth: pick(r, MONTHS), statusId: cur.id, statusChangedAt: at, needMore, onHold, paid, withdrawnAt, withdrawnReason, closedAt,
      assigneeId: actor, createdById: actor, createdAt, updatedAt: at, uploadConsentedAt: reached.length > 1 ? createdAt : null,
    });
    leadUpdates.push({ id: lead.id, at: createdAt });
    leadActs.push({ leadId: lead.id, actorId: actor, type: 'CONVERTED', toStatus: 'CONVERTED', createdAt });
  }

  for (let k = 0; k < dossiers.length; k += 500) await prisma.dossier.createMany({ data: dossiers.slice(k, k + 500) });
  for (let k = 0; k < events.length; k += 1000) await prisma.dossierEvent.createMany({ data: events.slice(k, k + 1000) });
  for (let k = 0; k < docs.length; k += 1000) await prisma.dossierDocument.createMany({ data: docs.slice(k, k + 1000) });
  for (let k = 0; k < files.length; k += 1000) await prisma.dossierFile.createMany({ data: files.slice(k, k + 1000) });
  for (const u of leadUpdates) await prisma.lead.update({ where: { id: u.id }, data: { convertedAt: u.at } });
  await prisma.leadActivity.createMany({ data: leadActs });
  const open = dossiers.filter((d) => !d.closedAt).length;
  log(`dossiers: ${dossiers.length} (${open} open), events: ${events.length}, documents: ${docs.length}, files: ${files.length}`);
}
