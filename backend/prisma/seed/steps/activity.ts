/**
 * Demo activity so the CMS and dashboard look like a system in use:
 * favourites, ~450 leads (with interests and a believable status history) and the audit trail.
 * Every row it writes is recognisable (lead ids start with "5eed", audit IPs are 203.0.113.x — the
 * RFC 5737 documentation range), so each run first deletes its own previous rows and nothing else.
 */
import { LeadSource, LeadStatus, Locale, Prisma, StudyLevel, Track, VisaType } from '@prisma/client';
import { normalizePhone } from '../../../src/modules/leads/domain/lead';
import { log, NOW, prisma, seedData } from '../lib/context';
import { chance, createRng, DAY_MS, int, pick, Rng, seedUuid, SEED_UUID_PREFIX, weighted } from '../lib/random';
import { vietnameseName, vietnamesePhone } from '../data/people';
import type { SeededAccounts, SeededUser } from './accounts';

const LEAD_COUNT = Number(process.env.SEED_LEAD_COUNT ?? 450);
const HOUR = 3_600_000;
export const SEED_IP_PREFIX = '203.0.113.';
const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
];

export interface SchoolRef { id: string; slug: string; nameVi: string; tier: string | null; isFeatured: boolean; regionId: string }
export interface PackageRef { id: string; code: string; track: Track }

export async function loadRefs(): Promise<{ schools: SchoolRef[]; packages: PackageRef[] }> {
  const schools = await prisma.school.findMany({
    where: { status: 'PUBLISHED', deletedAt: null },
    select: { id: true, slug: true, topTier: true, isFeatured: true, regionId: true, translations: { where: { locale: 'vi' }, select: { name: true } } },
    orderBy: { sortOrder: 'asc' },
  });
  const packages = await prisma.servicePackage.findMany({ where: { deletedAt: null, isPublished: true }, select: { id: true, code: true, track: true } });
  return {
    schools: schools.map((s) => ({ id: s.id, slug: s.slug, nameVi: s.translations[0]?.name ?? s.slug, tier: s.topTier, isFeatured: s.isFeatured, regionId: s.regionId })),
    packages,
  };
}

/** Popular schools get more favourites, clicks and leads. */
export const popularity = (s: SchoolRef) => ({ TOP1: 6, TOP2: 3.5, TOP3: 2 }[s.tier ?? ''] ?? 1) + (s.isFeatured ? 4 : 0);
export const pickSchool = (r: Rng, schools: SchoolRef[]) => weighted(r, schools.map((s) => [s, popularity(s)] as const));

const between = (r: Rng, from: Date, to: Date) => new Date(from.getTime() + r() * Math.max(0, to.getTime() - from.getTime()));
/** VN daytime (08:00–23:00 ICT) on the given day. */
const vnDaytime = (r: Rng, dayStart: number) => new Date(dayStart + (1 + r() * 15) * HOUR);
const minDate = (a: Date, b: Date) => (a < b ? a : b);

// ───────────── Favourites ─────────────

export async function seedFavorites(acc: SeededAccounts, schools: SchoolRef[]) {
  const r = createRng(11);
  const users = [...acc.students, ...(acc.demoStudent ? [acc.demoStudent] : [])];
  if (!users.length || !schools.length) return;
  await prisma.favoriteSchool.deleteMany({ where: { userId: { in: users.map((u) => u.id) } } });
  const rows: Prisma.FavoriteSchoolCreateManyInput[] = [];
  for (const u of users) {
    const n = u === acc.demoStudent ? 5 : chance(r, 0.25) ? 0 : int(r, 1, 8);
    const picked = new Set<SchoolRef>();
    while (picked.size < Math.min(n, schools.length)) picked.add(pickSchool(r, schools));
    for (const s of picked) rows.push({ userId: u.id, schoolId: s.id, createdAt: between(r, u.createdAt, NOW) });
  }
  await prisma.favoriteSchool.createMany({ data: rows, skipDuplicates: true });
  log(`favourites: ${rows.length}`);
}

// ───────────── Leads ─────────────

const NOTES: Record<Exclude<LeadStatus, 'NEW'>, string[]> = {
  CONTACTED: [
    'Đã gọi, bạn hẹn tối nay gọi lại để bàn với bố mẹ.',
    'Đã tư vấn qua Zalo, gửi danh sách 5 trường phù hợp.',
    'Gọi lần 1 không nghe máy, đã nhắn Zalo.',
    'Đang chờ bạn gửi bảng điểm THPT để đánh giá hồ sơ.',
    'Quan tâm hệ tiếng kỳ tháng 3, hỏi kỹ về chứng minh tài chính.',
    'Hẹn lên văn phòng thứ 7 tuần này.',
    'Đã gửi báo giá gói hồ sơ, bạn đang cân nhắc.',
  ],
  CONVERTED: [
    'Đã ký hợp đồng gói hồ sơ, đang chuẩn bị giấy tờ.',
    'Đã đóng phí, nộp hồ sơ kỳ tháng 9.',
    'Chốt gói trọn gói, phụ huynh đã chuyển khoản đợt 1.',
    'Đã có thư mời nhập học, chuẩn bị xin visa D-4.',
    'Ký hợp đồng gói lên chuyên ngành, đang luyện TOPIK 4.',
  ],
  CLOSED: [
    'Gọi 3 lần không liên lạc được.',
    'Bạn đã chọn trung tâm khác.',
    'Gia đình chưa đủ điều kiện tài chính, hẹn năm sau.',
    'Số điện thoại không đúng.',
    'Bạn đổi ý, muốn đi Nhật.',
    'Chỉ hỏi thông tin, chưa có nhu cầu.',
  ],
};

function levelFor(r: Rng, track: Track): StudyLevel {
  return track === 'STUDY_FROM_VN'
    ? weighted<StudyLevel>(r, [['LANGUAGE', 55], ['BACHELOR', 25], ['COLLEGE', 10], ['MASTER', 8], ['DOCTOR', 2]])
    : weighted<StudyLevel>(r, [['BACHELOR', 40], ['MASTER', 30], ['COLLEGE', 15], ['DOCTOR', 10], ['LANGUAGE', 5]]);
}

function statusFor(r: Rng, ageDays: number): LeadStatus {
  if (ageDays < 2) return 'NEW';
  if (ageDays < 7) return weighted<LeadStatus>(r, [['NEW', 50], ['CONTACTED', 50]]);
  if (ageDays < 30) return weighted<LeadStatus>(r, [['NEW', 10], ['CONTACTED', 45], ['CONVERTED', 20], ['CLOSED', 25]]);
  return weighted<LeadStatus>(r, [['NEW', 3], ['CONTACTED', 22], ['CONVERTED', 35], ['CLOSED', 40]]);
}

interface AuditRow { at: Date; actor: SeededUser | null; action: Prisma.AuditLogCreateManyInput['action']; resource: string; resourceId?: string | null; summary: string; before?: object | null; after?: object | null }

export async function seedLeads(acc: SeededAccounts, schools: SchoolRef[], packages: PackageRef[]): Promise<AuditRow[]> {
  const r = createRng(23);
  await prisma.$executeRawUnsafe(`DELETE FROM leads WHERE id::text LIKE '${SEED_UUID_PREFIX}%'`);
  if (!schools.length) return [];

  const leads: Prisma.LeadCreateManyInput[] = [];
  const interests: Prisma.LeadInterestCreateManyInput[] = [];
  const audits: AuditRow[] = [];
  const closedPeople: { fullName: string; phone: string; e164: string }[] = [];
  const consultants = acc.consultants.length ? acc.consultants : [acc.superAdmin].filter((x): x is SeededUser => !!x);
  const lockedSince = NOW.getTime() - 45 * DAY_MS;

  for (let i = 0; i < LEAD_COUNT; i++) {
    const id = seedUuid('lead', i);
    const ageDays = Math.floor(180 * Math.pow(r(), 1.5));
    const dayStart = Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth(), NOW.getUTCDate()) - ageDays * DAY_MS;
    const createdAt = minDate(vnDaytime(r, dayStart), new Date(NOW.getTime() - 5 * 60_000));

    // Who: a registered student (25%), a returning person whose old lead was closed (4%), or a new visitor.
    const student = chance(r, 0.25) ? pick(r, acc.students.filter((s) => s.createdAt < createdAt && s.phone)) : undefined;
    let person: { fullName: string; phone: string; e164: string };
    if (student?.phone) person = { fullName: student.fullName, phone: student.phone, e164: normalizePhone(student.phone) };
    else if (closedPeople.length && chance(r, 0.04)) person = pick(r, closedPeople);
    else {
      const n = vietnameseName(r);
      const ph = vietnamesePhone(r);
      person = { fullName: n.fullName, phone: ph.display, e164: normalizePhone(ph.display) };
    }

    const track: Track = student?.profileType ?? weighted<Track>(r, [['STUDY_FROM_VN', 75], ['MAJOR_IN_KR', 25]]);
    const studyLevel = levelFor(r, track);
    const visaType: VisaType = chance(r, 0.05) ? (studyLevel === 'LANGUAGE' ? 'D2' : 'D4') : studyLevel === 'LANGUAGE' ? 'D4' : 'D2';
    const locale: Locale = student?.locale ?? weighted<Locale>(r, [['vi', 90], ['en', 6], ['ko', 4]]);

    // Interests: the first one creates the lead, later ones (within the 7-day merge window) were merged into it.
    const count = weighted(r, [[1, 65], [2, 25], [3, 10]] as const);
    let at = createdAt;
    const trackPackages = packages.filter((p) => p.track === track);
    for (let k = 0; k < count && at <= NOW; k++) {
      const source = weighted<LeadSource>(r, [['HOME_HERO', 30], ['SERVICE_PACKAGE', 30], ['SCHOOL_DETAIL', 30], ['SCHOOL_COMPARE', 10]]);
      interests.push({
        id: seedUuid('interest', i, k), leadId: id, source, locale, createdAt: at,
        servicePackageId: source === 'SERVICE_PACKAGE' && trackPackages.length ? pick(r, trackPackages).id : null,
        schoolId: source === 'SCHOOL_DETAIL' || source === 'SCHOOL_COMPARE' ? pickSchool(r, schools).id : null,
      });
      at = new Date(at.getTime() + int(r, 2, 6 * 24) * HOUR);
    }
    const mine = interests.filter((x) => x.leadId === id);
    const lastInterestAt = mine[mine.length - 1].createdAt as Date;

    // Status history → audit trail.
    const status = statusFor(r, ageDays);
    let updatedAt = lastInterestAt;
    const actorAt = (t: Date) => pick(r, consultants.filter((c) => !c.isLocked || t.getTime() < lockedSince)) ?? consultants[0];
    if (status !== 'NEW') {
      const contactedAt = minDate(new Date(createdAt.getTime() + int(r, 1, 72) * HOUR), new Date(NOW.getTime() - HOUR));
      const actor = actorAt(contactedAt);
      audits.push({ at: contactedAt, actor, action: 'STATUS_CHANGE', resource: 'lead', resourceId: id, summary: 'Đổi trạng thái lead NEW → CONTACTED', before: { status: 'NEW' }, after: { status: 'CONTACTED' } });
      updatedAt = contactedAt;
      if (status === 'CONVERTED' || status === 'CLOSED') {
        const doneAt = minDate(new Date(contactedAt.getTime() + int(r, 1, 20) * DAY_MS), new Date(NOW.getTime() - 30 * 60_000));
        audits.push({ at: doneAt, actor, action: 'STATUS_CHANGE', resource: 'lead', resourceId: id, summary: `Đổi trạng thái lead CONTACTED → ${status}`, before: { status: 'CONTACTED' }, after: { status } });
        updatedAt = doneAt;
      }
    }
    if (status === 'CLOSED' || status === 'CONVERTED') closedPeople.push(person);

    leads.push({
      id, fullName: person.fullName, phone: person.phone, phoneNormalized: person.e164, track, studyLevel, visaType,
      source: mine[0].source, locale, lastInterestAt, status, consentedAt: createdAt, createdAt, updatedAt,
      internalNote: status !== 'NEW' && chance(r, 0.75) ? pick(r, NOTES[status]) : null,
      userId: student?.id ?? null,
    });
  }

  for (let k = 0; k < leads.length; k += 1000) await prisma.lead.createMany({ data: leads.slice(k, k + 1000) });
  for (let k = 0; k < interests.length; k += 1000) await prisma.leadInterest.createMany({ data: interests.slice(k, k + 1000) });
  const by = (s: LeadStatus) => leads.filter((l) => l.status === s).length;
  log(`leads: ${leads.length} (NEW ${by('NEW')}, CONTACTED ${by('CONTACTED')}, CONVERTED ${by('CONVERTED')}, CLOSED ${by('CLOSED')}), interests: ${interests.length}`);
  return audits;
}

// ───────────── Audit trail ─────────────

export async function seedAuditTrail(acc: SeededAccounts, leadAudits: AuditRow[]) {
  const r = createRng(31);
  await prisma.$executeRawUnsafe(`DELETE FROM audit_logs WHERE ip_address << '${SEED_IP_PREFIX}0/24'::inet`);
  const rows: AuditRow[] = [...leadAudits];
  const sa = acc.superAdmin;
  const admins = [sa, acc.demoAdmin, ...acc.contentEditors, ...acc.consultants].filter((x, i, a): x is SeededUser => !!x && a.indexOf(x) === i);
  const editors = acc.contentEditors.length ? acc.contentEditors : admins;
  const ago = (days: number) => new Date(NOW.getTime() - days * DAY_MS);

  // Logins: weekdays most staff, weekends a few.
  for (let d = 89; d >= 0; d--) {
    const dayStart = Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth(), NOW.getUTCDate()) - d * DAY_MS;
    const weekend = [0, 6].includes(new Date(dayStart).getUTCDay());
    for (const a of admins) {
      if (a.isLocked && dayStart > NOW.getTime() - 45 * DAY_MS) continue;
      if (dayStart < a.createdAt.getTime()) continue;
      if (!chance(r, weekend ? 0.15 : a === sa ? 0.5 : 0.75)) continue;
      const at = new Date(dayStart + (1 + r() * 3) * HOUR); // 08:00–11:00 ICT
      if (at <= NOW) rows.push({ at, actor: a, action: 'LOGIN', resource: 'auth', resourceId: a.id, summary: `Đăng nhập CMS: ${a.email}` });
    }
  }

  // Schools: creation + edits + featured toggles.
  const schools = await prisma.school.findMany({ select: { id: true, slug: true, createdAt: true, isFeatured: true, applicationFee: true, translations: { where: { locale: 'vi' }, select: { name: true } } } });
  for (const s of schools) {
    const name = s.translations[0]?.name ?? s.slug;
    rows.push({ at: s.createdAt, actor: sa, action: 'CREATE', resource: 'school', resourceId: s.id, summary: `Tạo trường ${name}` });
    if (s.isFeatured) rows.push({ at: new Date(s.createdAt.getTime() + 3 * DAY_MS), actor: sa, action: 'UPDATE', resource: 'school', resourceId: s.id, summary: `Bật nổi bật trường ${s.slug}`, before: { isFeatured: false }, after: { isFeatured: true } });
  }
  for (let k = 0; k < 140; k++) {
    const s = pick(r, schools);
    const at = between(r, new Date(Math.max(s.createdAt.getTime(), ago(120).getTime())), NOW);
    const change = pick(r, [
      { before: { applicationFee: s.applicationFee }, after: { applicationFee: (s.applicationFee ?? 100_000) + 10_000 } },
      { before: { hasDormitory: false }, after: { hasDormitory: true } },
      { before: { programs: int(r, 2, 6) }, after: { programs: int(r, 3, 8) } },
      { before: { highlights: ['Đông SV quốc tế'] }, after: { highlights: ['Đông SV quốc tế', 'Hỗ trợ việc làm thêm'] } },
      { before: { media: int(r, 2, 4) }, after: { media: int(r, 4, 6) } },
      { before: { scholarships: 2 }, after: { scholarships: 3 } },
    ]);
    rows.push({ at, actor: pick(r, editors), action: 'UPDATE', resource: 'school', resourceId: s.id, summary: `Sửa trường ${s.translations[0]?.name ?? s.slug}`, ...change });
  }

  // Catalog & packages.
  const majors = await prisma.major.findMany({ select: { id: true, slug: true, createdAt: true } });
  for (const m of majors.slice(-16)) rows.push({ at: ago(int(r, 100, 170)), actor: pick(r, editors), action: 'CREATE', resource: 'major', resourceId: m.id, summary: `Tạo ngành ${m.slug.toUpperCase()}` });
  const inactive = await prisma.major.findFirst({ where: { isActive: false }, select: { id: true, slug: true } });
  if (inactive) rows.push({ at: ago(20), actor: sa, action: 'UPDATE', resource: 'major', resourceId: inactive.id, summary: `Sửa ngành ${inactive.slug.toUpperCase()}`, before: { isActive: true }, after: { isActive: false } });
  const regions = await prisma.region.findMany({ select: { id: true, code: true } });
  for (const g of regions.slice(5)) rows.push({ at: ago(int(r, 120, 175)), actor: sa, action: 'CREATE', resource: 'region', resourceId: g.id, summary: `Tạo khu vực ${g.code}` });
  for (const p of seedData.packages.STUDY_FROM_VN.concat(seedData.packages.MAJOR_IN_KR)) {
    rows.push({ at: ago(int(r, 5, 150)), actor: pick(r, editors), action: 'UPDATE', resource: 'service_package', resourceId: null, summary: `Sửa gói ${p.code}`, before: { items: p.items.length - 1 }, after: { items: p.items.length } });
  }

  // Admin management (super admin only).
  const staff = admins.filter((a) => a !== sa);
  for (const a of staff) {
    rows.push({ at: a.createdAt, actor: sa, action: 'CREATE', resource: 'admin', resourceId: a.id, summary: `Tạo quản trị viên ${a.email}`, after: { email: a.email, fullName: a.fullName, role: 'admin' } });
    rows.push({ at: new Date(a.createdAt.getTime() + 10 * 60_000), actor: sa, action: 'PERMISSION_CHANGE', resource: 'permission', resourceId: a.id, summary: `Đổi quyền của ${a.email}` });
    if (a.isLocked) rows.push({ at: ago(45), actor: sa, action: 'UPDATE', resource: 'admin', resourceId: a.id, summary: `Sửa quản trị viên ${a.email}`, before: { isLocked: false }, after: { isLocked: true } });
  }

  // Students: locks + exports.
  for (const s of acc.students.filter((x) => x.isLocked)) {
    rows.push({ at: between(r, s.createdAt, NOW), actor: pick(r, acc.consultants.filter((c) => !c.isLocked)) ?? sa, action: 'UPDATE', resource: 'student', resourceId: s.id, summary: `Khoá học viên ${s.email}`, before: { isLocked: false }, after: { isLocked: true } });
  }
  const exporters = admins.filter((a) => /quanly|tuvan\.ha/.test(a.email) || a === sa || a === acc.demoAdmin);
  for (let k = 0; k < 24; k++) rows.push({ at: ago(r() * 90), actor: pick(r, exporters), action: 'EXPORT', resource: 'lead', summary: `Xuất Excel ${int(r, 20, 400)} lead` });
  for (let k = 0; k < 8; k++) rows.push({ at: ago(r() * 90), actor: pick(r, exporters), action: 'EXPORT', resource: 'student', summary: `Xuất Excel ${int(r, 30, 150)} học viên` });

  const ua = new Map(admins.map((a, i) => [a.id, USER_AGENTS[i % USER_AGENTS.length]]));
  const ip = new Map(admins.map((a, i) => [a.id, `${SEED_IP_PREFIX}${10 + i}`]));
  const data: Prisma.AuditLogCreateManyInput[] = rows
    .filter((x) => x.at <= NOW)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .map((x) => ({
      actorId: x.actor?.id ?? null, actorEmail: x.actor?.email ?? null, action: x.action, resource: x.resource, resourceId: x.resourceId ?? null,
      summary: x.summary, createdAt: x.at,
      changes: x.before || x.after ? ({ before: x.before ?? null, after: x.after ?? null } as Prisma.InputJsonValue) : Prisma.DbNull,
      ipAddress: x.actor ? ip.get(x.actor.id) ?? `${SEED_IP_PREFIX}1` : `${SEED_IP_PREFIX}1`,
      userAgent: x.actor ? ua.get(x.actor.id) ?? USER_AGENTS[0] : null,
    }));
  for (let k = 0; k < data.length; k += 1000) await prisma.auditLog.createMany({ data: data.slice(k, k + 1000) });
  log(`audit logs: ${data.length}`);
}

