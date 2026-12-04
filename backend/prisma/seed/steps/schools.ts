/**
 * Schools: 14 hand-written schools (seed-data.json, incl. the 6 featured) + ~60 generated ones
 * (data/universities.ts) with programs, scholarships and a photo gallery. Names carry the "[Mẫu]"
 * prefix because tuition and other numbers are sample data. Upsert by slug → safe to re-run.
 */
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { L3, Lang, LOCALES, log, NOW, prisma, SeedProgram, SeedSchool, seedData, WITH_DEMO_ACTIVITY } from '../lib/context';
import { createRng, DAY_MS, int, pick } from '../lib/random';
import { buildSchool } from '../data/school-content';
import { UNIVERSITIES } from '../data/universities';
import { majorSlug } from './reference';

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
const INSTRUCTION: Record<string, L3> = {
  KOREAN: { vi: 'tiếng Hàn', ko: '한국어', en: 'Korean' },
  ENGLISH: { vi: 'tiếng Anh', ko: '영어', en: 'English' },
  KOREAN_ENGLISH: { vi: 'tiếng Hàn và tiếng Anh', ko: '한국어·영어', en: 'Korean and English' },
};
const LANGUAGE_COURSE: L3 = { vi: 'Khoá tiếng Hàn chính quy', ko: '정규 한국어 과정', en: 'Regular Korean language course' };
const LANGUAGE_DESC: L3 = {
  vi: '6 cấp độ từ sơ cấp đến cao cấp, 20 giờ/tuần, mỗi kỳ 10 tuần. Có lớp luyện thi TOPIK và hoạt động trải nghiệm văn hoá.',
  ko: '초급부터 고급까지 6단계, 주 20시간, 학기당 10주. TOPIK 대비반과 문화체험 프로그램을 운영합니다.',
  en: '6 levels from beginner to advanced, 20 hours/week, 10 weeks per term. Includes TOPIK prep classes and cultural activities.',
};
const PROGRAM_NOTE: L3 = {
  vi: 'Hạn nộp hồ sơ khoảng 3 tháng trước kỳ nhập học.',
  ko: '입학 약 3개월 전까지 서류 접수.',
  en: 'Applications close about 3 months before the intake.',
};

function programDescription(p: SeedProgram, major: string, l: Lang): string {
  if (p.level === 'LANGUAGE') return LANGUAGE_DESC[l];
  const years = +(p.months / 12).toFixed(1);
  const lv = LEVEL_LABEL[p.level][l];
  const lang = INSTRUCTION[p.lang][l];
  return {
    vi: `Chương trình ${lv.toLowerCase()} ngành ${major}, thời gian ${years} năm, giảng dạy bằng ${lang}.`,
    ko: `${major} ${lv} 과정, 수업 기간 ${years}년, ${lang} 강의.`,
    en: `${lv} program in ${major}, ${years} years, taught in ${lang}.`,
  }[l];
}

function admissionText(s: SeedSchool, l: Lang): string {
  return Object.entries(s.loc[l].admissionByLevel)
    .map(([lv, items]) => `${LEVEL_LABEL[lv]?.[l] ?? lv}:\n${items.map((x) => `• ${x}`).join('\n')}`)
    .join('\n\n');
}

/** All schools to write, curated first (they keep their featured slots). Base mode (SEED_DEMO_DATA=false, e2e/CI) = curated only. */
export function allSchools(): SeedSchool[] {
  if (!WITH_DEMO_ACTIVITY) return seedData.schools;
  const curated = new Set(seedData.schools.map((s) => s.slug));
  const majorNames = Object.fromEntries(seedData.majors.map((m) => [m.code, m.n]));
  const active = new Set(seedData.majors.filter((m) => m.active !== false).map((m) => m.code));
  const generated = UNIVERSITIES.filter((u) => !curated.has(u.slug)).map((u) => buildSchool(u, majorNames, active));
  return [...seedData.schools, ...generated];
}

export const schoolSlug = (s: SeedSchool) => `mau-${s.slug}`;

export async function seedSchools(staff: { superAdminId: string | null; editorIds: string[] }) {
  const regions = new Map((await prisma.region.findMany()).map((r) => [r.code, r.id]));
  const majors = new Map((await prisma.major.findMany({ include: { translations: true } })).map((m) => [m.slug, m]));
  const schools = allSchools();
  const r = createRng(2024);
  let published = 0;

  for (const [i, s] of schools.entries()) {
    const regionId = regions.get(s.region);
    if (!regionId) throw new Error(`Unknown region ${s.region}`);
    const slug = schoolSlug(s);
    const status = s.status ?? 'PUBLISHED';
    if (status === 'PUBLISHED') published++;
    const createdAt = new Date(NOW.getTime() - int(r, 120, 200) * DAY_MS);
    const publishedAt = status === 'DRAFT' ? null : new Date(createdAt.getTime() + int(r, 1, 20) * DAY_MS);
    const scalars = {
      koreanName: s.ko, regionId, city: s.city, address: s.addr,
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.addr)}`,
      websiteUrl: `https://www.${s.web}`, ownership: s.own as Prisma.SchoolCreateInput['ownership'], foundedYear: s.founded,
      topTier: (s.tier ?? null) as Prisma.SchoolCreateInput['topTier'], totalStudents: s.students, internationalStudents: s.intl,
      hasDormitory: s.dorm, dormitoryFeeMin: s.dormFee?.[0] ?? null, dormitoryFeeMax: s.dormFee?.[1] ?? null, applicationFee: s.appFee,
      coverUrl: photo(PHOTO_IDS[i % PHOTO_IDS.length]), logoUrl: null,
      isFeatured: status === 'PUBLISHED' && s.featured > 0, featuredOrder: status === 'PUBLISHED' && s.featured > 0 ? s.featured : null,
      status, publishedAt, sortOrder: i,
      createdBy: staff.superAdminId, updatedBy: staff.editorIds.length ? pick(r, staff.editorIds) : staff.superAdminId,
    };

    await prisma.$transaction(async (tx) => {
      const school = await tx.school.upsert({ where: { slug }, create: { slug, createdAt, ...scalars }, update: { ...scalars, deletedAt: null } });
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
            seoTitle: `${s.loc[l].name} — ${{ vi: 'Du học Hàn Quốc', ko: '한국 유학', en: 'Study in Korea' }[l]}`.slice(0, 70),
            seoDescription: s.loc[l].overview.split('\n')[0].slice(0, 160),
          };
        }),
      });

      await tx.schoolProgram.deleteMany({ where: { schoolId: id } });
      const programRows = s.pr.map((p, j) => ({ id: randomUUID(), p, j, major: p.major ? majors.get(majorSlug(p.major)) : undefined }));
      await tx.schoolProgram.createMany({
        data: programRows.map(({ id: pid, p, j, major }) => ({
          id: pid, schoolId: id, level: p.level as Prisma.SchoolProgramCreateManyInput['level'], majorId: major?.id ?? null,
          tuitionAmount: p.fee, tuitionPeriod: p.period as Prisma.SchoolProgramCreateManyInput['tuitionPeriod'], topikMin: p.topik,
          durationMonths: p.months, intakes: p.intakes as Prisma.SchoolProgramCreateManyInput['intakes'] as never,
          instructionLanguage: p.lang as Prisma.SchoolProgramCreateManyInput['instructionLanguage'], sortOrder: j,
        })),
      });
      await tx.schoolProgramTranslation.createMany({
        data: programRows.flatMap(({ id: pid, p, major }) => LOCALES.map((l) => {
          const majorName = major?.translations.find((t) => t.locale === l)?.name ?? p.major ?? '';
          return { programId: pid, locale: l, name: p.level === 'LANGUAGE' ? LANGUAGE_COURSE[l] : majorName, description: programDescription(p, majorName, l), notes: PROGRAM_NOTE[l] };
        })),
      });

      await tx.schoolScholarship.deleteMany({ where: { schoolId: id } });
      const scRows = s.scholarships.map((sc, j) => ({ id: randomUUID(), sc, j }));
      await tx.schoolScholarship.createMany({ data: scRows.map(({ id: sid, sc, j }) => ({ id: sid, schoolId: id, discountPercent: sc.pct, sortOrder: j })) });
      await tx.schoolScholarshipTranslation.createMany({
        data: scRows.flatMap(({ id: sid, sc }) => LOCALES.map((l) => ({
          scholarshipId: sid, locale: l, name: sc.n[l], criteria: sc.c[l],
          benefit: ({ vi: `Giảm ${sc.pct}% học phí`, ko: `학비 ${sc.pct}% 감면`, en: `${sc.pct}% tuition off` } as L3)[l],
        }))),
      });

      await tx.schoolMedia.deleteMany({ where: { schoolId: id } });
      await tx.schoolMedia.createMany({
        data: s.loc.vi.gallery.map((alt, j) => ({ schoolId: id, url: photo(PHOTO_IDS[(i + j + 1) % PHOTO_IDS.length], 900), altText: alt, sortOrder: j })),
      });
    }, { maxWait: 20_000, timeout: 60_000 });
    if ((i + 1) % 10 === 0) log(`schools: ${i + 1}/${schools.length}`);
  }
  log(`schools: ${schools.length} (${published} published, ${schools.length - published} draft/archived)`);
}
