/**
 * Accounts. On Supabase every profile must be a real Auth user (profiles.id → auth.users.id),
 * so users are created with the service-role key; on a plain local Postgres only profiles are written.
 *  - 3 demo accounts from SEED_* env (super admin, admin, student) — unchanged behaviour.
 *  - 5 staff admins with different permission sets (one locked) — password = SEED_DEMO_ADMIN_PASSWORD.
 *  - ~150 demo students (…@demo.nko.vn) — password = SEED_DEMO_STUDENT_PASSWORD.
 */
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { Locale, Track } from '@prisma/client';
import { DEMO_ADMIN_PERMISSIONS, PermissionCode } from '../../../src/shared/domain/constants/permissions';
import { log, mapLimit, NOW, prisma, supabaseAdmin, WITH_DEMO_ACTIVITY } from '../lib/context';
import { ascii, chance, createRng, DAY_MS, int, seedUuid, weighted } from '../lib/random';
import { vietnameseName, vietnamesePhone } from '../data/people';

export const DEMO_STUDENT_DOMAIN = 'demo.nko.vn';
const STUDENT_COUNT = Number(process.env.SEED_STUDENT_COUNT ?? 150);

export interface SeededUser { id: string; email: string; fullName: string; createdAt: Date; phone: string | null; profileType: Track | null; locale: Locale; isLocked: boolean }
export interface SeededAccounts {
  superAdmin: SeededUser | null;
  demoAdmin: SeededUser | null;
  demoStudent: SeededUser | null;
  /** Admins who edit content (school updatedBy, audit actors for content). */
  contentEditors: SeededUser[];
  /** Admins who work leads/students (audit actors for lead status changes, exports). */
  consultants: SeededUser[];
  students: SeededUser[];
}

const P = (...codes: string[]) => codes as PermissionCode[];
const STAFF: { email: string; name: string; locked?: boolean; team: 'consult' | 'content' | 'manager'; perms: PermissionCode[] }[] = [
  { email: 'tuvan.ha@nko.vn', name: 'Trần Thu Hà', team: 'consult', perms: P('dashboard:read', 'lead:read', 'lead:create', 'lead:update', 'lead:export', 'dossier:read', 'dossier:create', 'dossier:update', 'dossier:export', 'student:read', 'student:update', 'school:read', 'post:read', 'post:create', 'post:update', 'post:delete') },
  { email: 'tuvan.huy@nko.vn', name: 'Lê Quang Huy', team: 'consult', perms: P('dashboard:read', 'lead:read', 'lead:create', 'lead:update', 'dossier:read', 'dossier:create', 'dossier:update', 'student:read', 'school:read', 'post:read', 'post:create', 'post:update') },
  { email: 'noidung.mai@nko.vn', name: 'Phạm Ngọc Mai', team: 'content', perms: P('dashboard:read', 'school:read', 'school:create', 'school:update', 'major:read', 'major:create', 'major:update', 'region:read', 'region:update', 'service_package:read', 'service_package:update', 'post:read', 'post:create', 'post:update', 'post:delete') },
  { email: 'quanly.khoa@nko.vn', name: 'Đỗ Minh Khoa', team: 'manager', perms: P('dashboard:read', 'lead:read', 'lead:export', 'dossier:read', 'dossier:export', 'student:read', 'student:export', 'audit_log:read', 'school:read', 'service_package:read') },
  { email: 'tuvan.tam@nko.vn', name: 'Vũ Thanh Tâm', team: 'consult', locked: true, perms: P('dashboard:read', 'lead:read', 'lead:update', 'student:read') },
];

/** email → Auth user, loaded once (listUsers is paginated). */
async function loadAuthUsers(supabase: SupabaseClient): Promise<Map<string, User>> {
  const map = new Map<string, User>();
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    for (const u of data.users) if (u.email) map.set(u.email.toLowerCase(), u);
    if (data.users.length < 1000) break;
  }
  return map;
}

interface AccountInput { email: string; password: string; fullName: string; role: 'student' | 'admin' | 'super_admin'; phone?: string | null; profileType?: Track | null; locale?: Locale; isLocked?: boolean; createdAt?: Date; lastLoginAt?: Date | null }

export class AccountWriter {
  private constructor(private readonly supabase: SupabaseClient | null, private readonly authUsers: Map<string, User>) {}

  static async create(): Promise<AccountWriter> {
    const supabase = supabaseAdmin();
    return new AccountWriter(supabase, supabase ? await loadAuthUsers(supabase) : new Map());
  }

  /** Auth user (create or reset password) → profile upsert. Returns the profile id. */
  async upsert(a: AccountInput): Promise<SeededUser> {
    const email = a.email.toLowerCase();
    let id = (await prisma.profile.findUnique({ where: { email }, select: { id: true } }))?.id;
    if (this.supabase) {
      const existing = this.authUsers.get(email);
      if (existing) {
        id = existing.id;
        const { error } = await this.supabase.auth.admin.updateUserById(id, { password: a.password, email_confirm: true });
        if (error) throw new Error(`updateUser (${a.role}): ${error.message}`);
      } else {
        const { data, error } = await this.supabase.auth.admin.createUser({ email, password: a.password, email_confirm: true, user_metadata: { full_name: a.fullName } });
        if (error || !data.user) throw new Error(`createUser (${a.role}): ${error?.message}`);
        id = data.user.id;
        this.authUsers.set(email, data.user);
      }
    }
    id ??= seedUuid('profile', email);
    const fields = {
      email, fullName: a.fullName, role: a.role, phone: a.phone ?? null, profileType: a.profileType ?? null,
      preferredLocale: a.locale ?? 'vi', isLocked: a.isLocked ?? false, lastLoginAt: a.lastLoginAt ?? null,
      ...(a.createdAt ? { createdAt: a.createdAt } : {}),
    };
    const row = await prisma.profile.upsert({ where: { id }, create: { id, ...fields }, update: fields });
    return { id, email, fullName: a.fullName, createdAt: row.createdAt, phone: row.phone, profileType: row.profileType, locale: row.preferredLocale, isLocked: row.isLocked };
  }
}

async function grant(userId: string, codes: readonly PermissionCode[], grantedBy: string | null) {
  await prisma.$transaction([
    prisma.userPermission.deleteMany({ where: { userId } }),
    prisma.userPermission.createMany({ data: codes.map((permissionCode) => ({ userId, permissionCode, grantedBy })) }),
  ]);
}

export async function seedAccounts(): Promise<SeededAccounts> {
  const w = await AccountWriter.create();
  const env = (k: string) => process.env[k];
  const r = createRng(77);
  const recentLogin = () => new Date(NOW.getTime() - int(r, 0, 72) * 3_600_000);

  const demo = async (role: AccountInput['role'], prefix: string, fallbackName: string) => {
    const email = env(`${prefix}_EMAIL`);
    const password = env(`${prefix}_PASSWORD`);
    if (!email || !password) {
      console.warn(`skip ${role}: ${prefix}_EMAIL/PASSWORD missing`);
      return null;
    }
    const u = await w.upsert({
      email, password, role, fullName: env(`${prefix}_NAME`) ?? fallbackName, lastLoginAt: recentLogin(),
      createdAt: new Date(NOW.getTime() - 200 * DAY_MS), ...(role === 'student' ? { profileType: 'STUDY_FROM_VN' as Track, phone: '0912 345 678' } : {}),
    });
    log(`account ready: ${role}`);
    return u;
  };
  const superAdmin = await demo('super_admin', 'SEED_SUPER_ADMIN', 'NKO Super Admin');
  const demoAdmin = await demo('admin', 'SEED_DEMO_ADMIN', 'NKO Admin');
  const demoStudent = await demo('student', 'SEED_DEMO_STUDENT', 'Học viên demo');
  if (demoAdmin) await grant(demoAdmin.id, DEMO_ADMIN_PERMISSIONS, superAdmin?.id ?? null);

  const result: SeededAccounts = { superAdmin, demoAdmin, demoStudent, contentEditors: [], consultants: [], students: [] };
  if (demoAdmin) result.contentEditors.push(demoAdmin);
  if (demoAdmin) result.consultants.push(demoAdmin);
  if (!WITH_DEMO_ACTIVITY) return result;

  const staffPassword = env('SEED_DEMO_ADMIN_PASSWORD');
  if (staffPassword) {
    for (const [i, s] of STAFF.entries()) {
      const u = await w.upsert({
        email: s.email, password: staffPassword, role: 'admin', fullName: s.name, isLocked: s.locked,
        phone: vietnamesePhone(r).display,
        createdAt: new Date(NOW.getTime() - (190 - i * 20) * DAY_MS), lastLoginAt: s.locked ? new Date(NOW.getTime() - 45 * DAY_MS) : recentLogin(),
      });
      await grant(u.id, s.perms, superAdmin?.id ?? null);
      if (!s.locked && s.team === 'content') result.contentEditors.push(u);
      if (!s.locked && s.team === 'consult') result.consultants.push(u);
      if (s.locked) result.consultants.push(u); // handled leads before leaving
    }
    log(`staff admins: ${STAFF.length}`);
  }

  const studentPassword = env('SEED_DEMO_STUDENT_PASSWORD');
  if (studentPassword) {
    const used = new Set<string>();
    const inputs: AccountInput[] = Array.from({ length: STUDENT_COUNT }, (_, i) => {
      const p = vietnameseName(r);
      let local = `${ascii(p.given)}.${ascii(p.family)}`.replace(/\s+/g, '');
      if (used.has(local)) local = `${local}${int(r, 1, 99)}`;
      used.add(local);
      // Sign-ups grow over time: more recent accounts than old ones.
      const ageDays = Math.floor(180 * Math.pow(r(), 1.6));
      const createdAt = new Date(NOW.getTime() - ageDays * DAY_MS - int(r, 0, 86_399) * 1000);
      return {
        email: `${local}@${DEMO_STUDENT_DOMAIN}`, password: studentPassword, role: 'student' as const, fullName: p.fullName,
        phone: chance(r, 0.7) ? vietnamesePhone(r).display : null,
        profileType: weighted<Track | null>(r, [['STUDY_FROM_VN', 70], ['MAJOR_IN_KR', 25], [null, 5]]),
        locale: weighted<Locale>(r, [['vi', 85], ['en', 10], ['ko', 5]]),
        isLocked: i % 37 === 5,
        createdAt,
        lastLoginAt: chance(r, 0.9) ? new Date(createdAt.getTime() + r() * (NOW.getTime() - createdAt.getTime())) : null,
      };
    });
    result.students = await mapLimit(inputs, 6, async (a, i) => {
      const u = await w.upsert(a);
      if ((i + 1) % 50 === 0) log(`students: ${i + 1}/${inputs.length}`);
      return u;
    });
    log(`demo students: ${result.students.length}`);
  }
  return result;
}
