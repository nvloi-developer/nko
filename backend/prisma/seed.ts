/**
 * Idempotent seed (DATABASE_DESIGN §5): permissions, regions, majors, 6 service packages,
 * 14 SAMPLE schools (names prefixed "[Mẫu]" — not real data) and 3 demo accounts from SEED_* env.
 * Run: npm run seed   (re-running updates the same rows; it never deletes CMS-created data).
 */
import { PrismaClient, Prisma } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ALL_PERMISSION_CODES, DEMO_ADMIN_PERMISSIONS } from '../src/shared/domain/constants/permissions';
import { STORAGE_BUCKET_PUBLIC_MEDIA } from '../src/shared/domain/constants/limits';

type L3 = { vi: string; ko: string; en: string };
type Lang = keyof L3;
const LOCALES: Lang[] = ['vi', 'ko', 'en'];

interface SeedProgram { level: string; major: string | null; fee: number; period: string; topik: number; months: number; intakes: string[]; lang: string }
interface SeedSchool {
  slug: string; ko: string; n: L3; region: string; city: string; addr: string; tier: string | null; own: string; founded: number;
  students: number; intl: number; dorm: boolean; dormFee: [number, number] | null; appFee: number; featured: number; web: string;
  pr: SeedProgram[]; scholarships: { key: string; pct: number; n: L3; c: L3 }[];
  loc: Record<Lang, { name: string; overview: string; highlights: string[]; admissionByLevel: Record<string, string[]>; dorm: string; gallery: string[] }>;
}
interface SeedData {
  regions: { code: string; n: L3 }[];
  majors: { code: string; n: L3 }[];
  packages: Record<'STUDY_FROM_VN' | 'MAJOR_IN_KR', { code: string; hl: boolean; n: L3; items: L3[] }[]>;
  schools: SeedSchool[];
}

const prisma = new PrismaClient();
const data = JSON.parse(readFileSync(join(__dirname, 'seed-data.json'), 'utf8')) as SeedData;

const SAMPLE_PREFIX: L3 = { vi: '[Mẫu] ', ko: '[샘플] ', en: '[Sample] ' };
const PHOTO_IDS = [
  '1742747215638-0105cbcd2645', '1702737832079-ed5864397f92', '1728390589073-07e936311aa9', '1777823627849-8fc134d3a826',
  '1788145748927-f75f967ce563', '1762572336330-726cdf5ff954', '1575031623944-62a63e5e133f', '1602885220591-024966adaedb',
  '1625640776489-4186592c6f00', '1777731476530-bd4e64645d16', '1724322727370-da4b1fcd8fc0', '1541829070764-84a7d30dd3f3',
];
const photo = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?w=${w}&q=72&auto=format&fit=crop`;
const LEVEL_LABEL: Record<string, L3> = {
  LANGUAGE: { vi: 'Hệ tiếng Hàn (D-4)', ko: '어학연수 (D-4)', en: 'Korean language (D-4)' },
  COLLEGE: { vi: 'Cao đẳng', ko: '전문학사', en: 'College' },
  BACHELOR: { vi: 'Đại học', ko: '학사', en: 'Bachelor' },
  MASTER: { vi: 'Thạc sỹ', ko: '석사', en: 'Master' },
  DOCTOR: { vi: 'Tiến sỹ', ko: '박사', en: 'Doctorate' },
  POSTGRAD: { vi: 'Sau đại học', ko: '대학원', en: 'Postgraduate' },
};
const LANGUAGE_COURSE: L3 = { vi: 'Khoá tiếng Hàn chính quy', ko: '정규 한국어 과정', en: 'Regular Korean language course' };
const PROGRAM_NOTE: L3 = {
  vi: 'Hạn nộp hồ sơ khoảng 3 tháng trước kỳ nhập học.',
  ko: '입학 약 3개월 전까지 서류 접수.',
  en: 'Applications close about 3 months before the intake.',
};
const majorSlug = (code: string) => code.toLowerCase();

async function seedPermissions() {
  for (const [i, code] of ALL_PERMISSION_CODES.entries()) {
    const [resource, action] = code.split(':');
    await prisma.permission.upsert({ where: { code }, create: { code, resource, action, sortOrder: i }, update: { resource, action, sortOrder: i } });
  }
}

async function seedCatalog() {
  for (const [i, r] of data.regions.entries()) {
    const row = await prisma.region.upsert({ where: { code: r.code }, create: { code: r.code, sortOrder: i }, update: { sortOrder: i, deletedAt: null } });
    for (const l of LOCALES) {
      await prisma.regionTranslation.upsert({
        where: { regionId_locale: { regionId: row.id, locale: l } }, create: { regionId: row.id, locale: l, name: r.n[l] }, update: { name: r.n[l] },
      });
    }
  }
  for (const [i, m] of data.majors.entries()) {
    const slug = majorSlug(m.code);
    const row = await prisma.major.upsert({ where: { slug }, create: { slug, sortOrder: i }, update: { sortOrder: i, deletedAt: null } });
    for (const l of LOCALES) {
      await prisma.majorTranslation.upsert({
        where: { majorId_locale: { majorId: row.id, locale: l } }, create: { majorId: row.id, locale: l, name: m.n[l] }, update: { name: m.n[l] },
      });
    }
  }
}

async function seedPackages() {
  for (const track of ['STUDY_FROM_VN', 'MAJOR_IN_KR'] as const) {
    for (const [i, p] of data.packages[track].entries()) {
      await prisma.$transaction(async (tx) => {
        const row = await tx.servicePackage.upsert({
          where: { code: p.code },
          create: { code: p.code, track, isHighlighted: p.hl, isPublished: true, sortOrder: i },
          update: { track, isHighlighted: p.hl, sortOrder: i, deletedAt: null },
        });
        await tx.servicePackageTranslation.deleteMany({ where: { packageId: row.id } });
        await tx.servicePackageTranslation.createMany({
          data: LOCALES.map((l) => ({
            packageId: row.id, locale: l, name: p.n[l],
            badge: p.hl ? ({ vi: 'Phổ biến nhất', ko: '가장 인기', en: 'Most popular' } as L3)[l] : null,
          })),
        });
        await tx.servicePackageItem.deleteMany({ where: { packageId: row.id } });
        for (const [j, item] of p.items.entries()) {
          await tx.servicePackageItem.create({
            data: { packageId: row.id, sortOrder: j, translations: { create: LOCALES.map((l) => ({ locale: l, content: item[l] })) } },
          });
        }
      });
    }
  }
}

function admissionText(s: SeedSchool, l: Lang): string {
  return Object.entries(s.loc[l].admissionByLevel)
    .map(([lv, items]) => `${LEVEL_LABEL[lv]?.[l] ?? lv}:\n${items.map((x) => `• ${x}`).join('\n')}`)
    .join('\n\n');
}

async function seedSchools() {
  const regions = new Map((await prisma.region.findMany()).map((r) => [r.code, r.id]));
  const majors = new Map((await prisma.major.findMany({ include: { translations: true } })).map((m) => [m.slug, m]));
  for (const [i, s] of data.schools.entries()) {
    const regionId = regions.get(s.region);
    if (!regionId) throw new Error(`Unknown region ${s.region}`);
    const slug = `mau-${s.slug}`;
    const cover = PHOTO_IDS[i % PHOTO_IDS.length];
    const scalars = {
      koreanName: s.ko, regionId, city: s.city, address: s.addr,
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.addr)}`,
      websiteUrl: `https://www.${s.web}`, ownership: s.own as Prisma.SchoolCreateInput['ownership'], foundedYear: s.founded,
      topTier: (s.tier ?? null) as Prisma.SchoolCreateInput['topTier'], totalStudents: s.students, internationalStudents: s.intl,
      hasDormitory: s.dorm, dormitoryFeeMin: s.dormFee?.[0] ?? null, dormitoryFeeMax: s.dormFee?.[1] ?? null, applicationFee: s.appFee,
      coverUrl: photo(cover), logoUrl: null, isFeatured: s.featured > 0, featuredOrder: s.featured > 0 ? s.featured : null,
      status: 'PUBLISHED' as const, publishedAt: new Date(), sortOrder: i,
    };
    await prisma.$transaction(async (tx) => {
      const school = await tx.school.upsert({ where: { slug }, create: { slug, ...scalars }, update: { ...scalars, deletedAt: null } });
      const id = school.id;
      await tx.schoolTranslation.deleteMany({ where: { schoolId: id } });
      await tx.schoolTranslation.createMany({
        data: LOCALES.map((l) => {
          const name = SAMPLE_PREFIX[l] + s.loc[l].name;
          return {
            schoolId: id, locale: l, name,
            shortDescription: s.loc[l].overview.split('\n')[0].slice(0, 220),
            overview: s.loc[l].overview, highlights: s.loc[l].highlights,
            admissionRequirements: admissionText(s, l), dormitoryInfo: s.loc[l].dorm,
          };
        }),
      });
      await tx.schoolProgram.deleteMany({ where: { schoolId: id } });
      for (const [j, p] of s.pr.entries()) {
        const major = p.major ? majors.get(majorSlug(p.major)) : null;
        await tx.schoolProgram.create({
          data: {
            schoolId: id, level: p.level as Prisma.SchoolProgramCreateInput['level'], majorId: major?.id ?? null,
            tuitionAmount: p.fee, tuitionPeriod: p.period as Prisma.SchoolProgramCreateInput['tuitionPeriod'], topikMin: p.topik,
            durationMonths: p.months, intakes: p.intakes as Prisma.SchoolProgramCreateInput['intakes'] as never,
            instructionLanguage: p.lang as Prisma.SchoolProgramCreateInput['instructionLanguage'], sortOrder: j,
            translations: {
              create: LOCALES.map((l) => ({
                locale: l,
                name: p.level === 'LANGUAGE' ? LANGUAGE_COURSE[l] : major?.translations.find((t) => t.locale === l)?.name ?? p.major ?? '',
                notes: PROGRAM_NOTE[l],
              })),
            },
          },
        });
      }
      await tx.schoolScholarship.deleteMany({ where: { schoolId: id } });
      for (const [j, sc] of s.scholarships.entries()) {
        await tx.schoolScholarship.create({
          data: {
            schoolId: id, discountPercent: sc.pct, sortOrder: j,
            translations: {
              create: LOCALES.map((l) => ({
                locale: l, name: sc.n[l], criteria: sc.c[l],
                benefit: ({ vi: `Giảm ${sc.pct}% học phí`, ko: `학비 ${sc.pct}% 감면`, en: `${sc.pct}% tuition off` } as L3)[l],
              })),
            },
          },
        });
      }
      await tx.schoolMedia.deleteMany({ where: { schoolId: id } });
      await tx.schoolMedia.createMany({
        data: s.loc.vi.gallery.map((alt, j) => ({ schoolId: id, url: photo(PHOTO_IDS[(i + j) % PHOTO_IDS.length], 900), altText: alt, sortOrder: j })),
      });
    });
  }
}

/** Service-role client when real Supabase keys are set; null on the local test DB. */
function supabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key && !url.includes('example') ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

/** Public bucket for CMS images (logo, cover, gallery). Uploads go through backend-signed URLs only. */
async function seedStorage() {
  const supabase = supabaseAdmin();
  if (!supabase) return;
  const options = { public: true, fileSizeLimit: 5 * 1024 * 1024, allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'] };
  const { data } = await supabase.storage.getBucket(STORAGE_BUCKET_PUBLIC_MEDIA);
  const { error } = data
    ? await supabase.storage.updateBucket(STORAGE_BUCKET_PUBLIC_MEDIA, options)
    : await supabase.storage.createBucket(STORAGE_BUCKET_PUBLIC_MEDIA, options);
  if (error) throw new Error(`storage bucket: ${error.message}`);
  console.log(`storage bucket ready: ${STORAGE_BUCKET_PUBLIC_MEDIA}`);
}

/** Demo accounts: Supabase Auth user (service role) → profile role + grants. Local test DB: profile only. */
async function seedAccounts() {
  const supabase = supabaseAdmin();

  const accounts = [
    { role: 'super_admin' as const, email: process.env.SEED_SUPER_ADMIN_EMAIL, password: process.env.SEED_SUPER_ADMIN_PASSWORD, name: process.env.SEED_SUPER_ADMIN_NAME ?? 'NKO Super Admin' },
    { role: 'admin' as const, email: process.env.SEED_DEMO_ADMIN_EMAIL, password: process.env.SEED_DEMO_ADMIN_PASSWORD, name: process.env.SEED_DEMO_ADMIN_NAME ?? 'NKO Admin' },
    { role: 'student' as const, email: process.env.SEED_DEMO_STUDENT_EMAIL, password: process.env.SEED_DEMO_STUDENT_PASSWORD, name: process.env.SEED_DEMO_STUDENT_NAME ?? 'Học viên demo' },
  ];
  for (const a of accounts) {
    if (!a.email || !a.password) {
      console.warn(`skip ${a.role}: SEED_* email/password missing`);
      continue;
    }
    const email = a.email.toLowerCase();
    let id = (await prisma.profile.findUnique({ where: { email } }))?.id;
    if (supabase) {
      const { data: list } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const existing = list?.users.find((u) => u.email?.toLowerCase() === email);
      if (existing) {
        id = existing.id;
        await supabase.auth.admin.updateUserById(id, { password: a.password, email_confirm: true });
      } else {
        const { data: created, error } = await supabase.auth.admin.createUser({ email, password: a.password, email_confirm: true, user_metadata: { full_name: a.name } });
        if (error || !created.user) throw new Error(`createUser ${email}: ${error?.message}`);
        id = created.user.id;
      }
    }
    id ??= randomUUID();
    await prisma.profile.upsert({
      where: { id },
      create: { id, email, fullName: a.name, role: a.role, profileType: a.role === 'student' ? 'STUDY_FROM_VN' : null },
      update: { email, fullName: a.name, role: a.role, isLocked: false, ...(a.role === 'student' ? { profileType: 'STUDY_FROM_VN' } : {}) },
    });
    if (a.role === 'admin') {
      await prisma.userPermission.deleteMany({ where: { userId: id } });
      await prisma.userPermission.createMany({ data: DEMO_ADMIN_PERMISSIONS.map((permissionCode) => ({ userId: id!, permissionCode })) });
    }
    console.log(`account ready: ${a.role}`);
  }
}

async function main() {
  await seedPermissions();
  await seedCatalog();
  await seedPackages();
  await seedSchools();
  await seedStorage();
  await seedAccounts();
  console.log('Seed done.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
