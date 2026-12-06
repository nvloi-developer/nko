/** Reference data: permission catalogue, regions, majors, service packages, Storage bucket. */
import { ALL_PERMISSION_CODES } from '../../../src/shared/domain/constants/permissions';
import { STORAGE_BUCKET_PUBLIC_MEDIA } from '../../../src/shared/domain/constants/limits';
import { L3, LOCALES, log, prisma, seedData, supabaseAdmin } from '../lib/context';

export async function seedPermissions() {
  for (const [i, code] of ALL_PERMISSION_CODES.entries()) {
    const [resource, action] = code.split(':');
    await prisma.permission.upsert({ where: { code }, create: { code, resource, action, sortOrder: i }, update: { resource, action, sortOrder: i } });
  }
  log(`permissions: ${ALL_PERMISSION_CODES.length}`);
}

export const majorSlug = (code: string) => code.toLowerCase();

export async function seedCatalog() {
  for (const [i, r] of seedData.regions.entries()) {
    const isActive = r.active ?? true;
    const row = await prisma.region.upsert({ where: { code: r.code }, create: { code: r.code, sortOrder: i, isActive }, update: { sortOrder: i, isActive, deletedAt: null } });
    await prisma.regionTranslation.deleteMany({ where: { regionId: row.id } });
    await prisma.regionTranslation.createMany({ data: LOCALES.map((l) => ({ regionId: row.id, locale: l, name: r.n[l] })) });
  }
  for (const [i, m] of seedData.majors.entries()) {
    const slug = majorSlug(m.code);
    const isActive = m.active ?? true;
    const row = await prisma.major.upsert({ where: { slug }, create: { slug, sortOrder: i, isActive }, update: { sortOrder: i, isActive, deletedAt: null } });
    await prisma.majorTranslation.deleteMany({ where: { majorId: row.id } });
    await prisma.majorTranslation.createMany({ data: LOCALES.map((l) => ({ majorId: row.id, locale: l, name: m.n[l] })) });
  }
  log(`regions: ${seedData.regions.length}, majors: ${seedData.majors.length}`);
}

const POPULAR: L3 = { vi: 'Phổ biến nhất', ko: '가장 인기', en: 'Most popular' };
const FOOTNOTE: L3 = { vi: 'Tư vấn & đánh giá hồ sơ miễn phí', ko: '무료 상담 및 서류 평가', en: 'Free advice & profile review' };

export async function seedPackages() {
  let n = 0;
  for (const track of ['STUDY_FROM_VN', 'MAJOR_IN_KR'] as const) {
    for (const [i, p] of seedData.packages[track].entries()) {
      await prisma.$transaction(async (tx) => {
        const row = await tx.servicePackage.upsert({
          where: { code: p.code },
          create: { code: p.code, track, isHighlighted: p.hl, isPublished: true, sortOrder: i },
          update: { track, isHighlighted: p.hl, sortOrder: i, deletedAt: null },
        });
        await tx.servicePackageTranslation.deleteMany({ where: { packageId: row.id } });
        await tx.servicePackageTranslation.createMany({
          data: LOCALES.map((l) => ({ packageId: row.id, locale: l, name: p.n[l], badge: p.hl ? POPULAR[l] : null, footnote: FOOTNOTE[l] })),
        });
        await tx.servicePackageItem.deleteMany({ where: { packageId: row.id } });
        for (const [j, item] of p.items.entries()) {
          await tx.servicePackageItem.create({
            data: { packageId: row.id, sortOrder: j, translations: { create: LOCALES.map((l) => ({ locale: l, content: item[l] })) } },
          });
        }
      });
      n++;
    }
  }
  log(`service packages: ${n}`);
}

/** Public bucket for CMS images (logo, cover, gallery). Uploads go through backend-signed URLs only. */
export async function seedStorage() {
  const supabase = supabaseAdmin();
  if (!supabase) return log('storage: skipped (no Supabase keys)');
  const options = { public: true, fileSizeLimit: 5 * 1024 * 1024, allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'] };
  const { data } = await supabase.storage.getBucket(STORAGE_BUCKET_PUBLIC_MEDIA);
  const { error } = data
    ? await supabase.storage.updateBucket(STORAGE_BUCKET_PUBLIC_MEDIA, options)
    : await supabase.storage.createBucket(STORAGE_BUCKET_PUBLIC_MEDIA, options);
  if (error) throw new Error(`storage bucket: ${error.message}`);
  log(`storage bucket ready: ${STORAGE_BUCKET_PUBLIC_MEDIA}`);
}
