import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Locale, SchoolSort, StudyLevel } from '../../../shared/domain/constants/enums';
import { pickTranslation } from '../../../shared/domain/translation';
import { Paginated } from '../../../shared/application/paginated';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { ProgramCriteria, SchoolSearchCriteria } from '../domain/school-search-criteria';
import { SchoolReader } from '../application/school.ports';
import { SchoolCard, SchoolCompareColumn, SchoolDetail } from '../application/school.read-models';
import { cardInclude, LEVEL_ORDER, toSchoolCard } from './school-card.mapper';

const PUBLISHED: Prisma.SchoolWhereInput = { status: 'PUBLISHED', deletedAt: null };

/** ORDER BY fragments come from this fixed map only — never from user input. */
const ORDER_BY: Record<SchoolSort, Prisma.Sql> = {
  RELEVANCE: Prisma.sql`top_tier ASC NULLS LAST, is_featured DESC, min_tuition ASC NULLS LAST, min_topik ASC NULLS LAST, sort_name ASC`,
  TOP_TIER: Prisma.sql`top_tier ASC NULLS LAST, sort_name ASC`,
  TUITION_ASC: Prisma.sql`min_tuition ASC NULLS LAST, sort_name ASC`,
  TUITION_DESC: Prisma.sql`min_tuition DESC NULLS LAST, sort_name ASC`,
  TOPIK_ASC: Prisma.sql`min_topik ASC NULLS LAST, sort_name ASC`,
  TOPIK_DESC: Prisma.sql`min_topik DESC NULLS LAST, sort_name ASC`,
  NAME_ASC: Prisma.sql`sort_name ASC`,
};

const escapeLike = (s: string): string => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** All program conditions in ONE predicate so they must match the same program (DATABASE_DESIGN §4.3). */
function programPredicate(c: ProgramCriteria): Prisma.Sql {
  const parts: Prisma.Sql[] = [Prisma.sql`p.school_id = s.id`, Prisma.sql`p.is_active`];
  if (c.levels.length) parts.push(Prisma.sql`p.level::text IN (${Prisma.join(c.levels)})`);
  if (c.programTypes.length) parts.push(Prisma.sql`p.program_type::text IN (${Prisma.join(c.programTypes)})`);
  if (c.majorIds.length) parts.push(Prisma.sql`p.major_id::text IN (${Prisma.join(c.majorIds)})`);
  if (c.topikLevels.length) parts.push(Prisma.sql`p.topik_min IN (${Prisma.join(c.topikLevels)})`);
  if (c.tuitionBands.length) {
    const bands = c.tuitionBands.map((b) => {
      const conds: Prisma.Sql[] = [];
      if (b.min !== null) conds.push(Prisma.sql`p.annual_tuition_krw >= ${b.min}`);
      if (b.max !== null) conds.push(Prisma.sql`p.annual_tuition_krw < ${b.max}`);
      return Prisma.sql`(${Prisma.join(conds, ' AND ')})`;
    });
    parts.push(Prisma.sql`(${Prisma.join(bands, ' OR ')})`);
  }
  return Prisma.join(parts, ' AND ');
}

@Injectable()
export class PrismaSchoolReader implements SchoolReader {
  constructor(private readonly prisma: PrismaService) {}

  async search(c: SchoolSearchCriteria): Promise<Paginated<SchoolCard>> {
    const where: Prisma.Sql[] = [Prisma.sql`s.status = 'PUBLISHED'`, Prisma.sql`s.deleted_at IS NULL`];
    if (c.regionIds.length) where.push(Prisma.sql`s.region_id::text IN (${Prisma.join(c.regionIds)})`);
    if (c.topTiers.length) where.push(Prisma.sql`s.top_tier::text IN (${Prisma.join(c.topTiers)})`);
    const prog = programPredicate(c.program);
    if (c.hasProgramFilter) where.push(Prisma.sql`EXISTS (SELECT 1 FROM school_programs p WHERE ${prog})`);
    if (c.keyword) {
      const like = `%${escapeLike(c.keyword)}%`;
      where.push(Prisma.sql`(s.korean_name ILIKE ${like} OR s.slug ILIKE ${like}
        OR EXISTS (SELECT 1 FROM school_translations t WHERE t.school_id = s.id AND t.name ILIKE ${like}))`);
    }
    const offset = (c.page - 1) * c.pageSize;
    const rows = await this.prisma.$queryRaw<{ id: string; total: bigint }[]>`
      WITH matched AS (
        SELECT s.id, s.top_tier, s.is_featured,
          (SELECT min(p.annual_tuition_krw) FROM school_programs p WHERE ${prog}) AS min_tuition,
          (SELECT min(p.topik_min) FROM school_programs p WHERE ${prog}) AS min_topik,
          lower(coalesce(tl.name, tv.name, s.korean_name)) AS sort_name
        FROM schools s
        LEFT JOIN school_translations tl ON tl.school_id = s.id AND tl.locale::text = ${c.locale}
        LEFT JOIN school_translations tv ON tv.school_id = s.id AND tv.locale = 'vi'
        WHERE ${Prisma.join(where, ' AND ')}
      )
      SELECT id::text AS id, count(*) OVER () AS total FROM matched
      ORDER BY ${ORDER_BY[c.sort]}, id
      LIMIT ${c.pageSize} OFFSET ${offset}`;
    const total = rows.length ? Number(rows[0].total) : await this.countOnly(where);
    const items = await this.findCardsByIds(rows.map((r) => r.id), c.locale);
    return { items, page: c.page, pageSize: c.pageSize, total };
  }

  /** Page beyond the last result: still report the real total. */
  private async countOnly(where: Prisma.Sql[]): Promise<number> {
    const r = await this.prisma.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM schools s WHERE ${Prisma.join(where, ' AND ')}`;
    return Number(r[0]?.n ?? 0);
  }

  async findFeatured(limit: number, locale: Locale): Promise<SchoolCard[]> {
    const rows = await this.prisma.school.findMany({
      where: { ...PUBLISHED, isFeatured: true },
      orderBy: [{ featuredOrder: { sort: 'asc', nulls: 'last' } }, { sortOrder: 'asc' }, { slug: 'asc' }],
      take: limit,
      include: cardInclude(locale),
    });
    return rows.map((r) => toSchoolCard(r, locale));
  }

  async findCardsByIds(ids: string[], locale: Locale): Promise<SchoolCard[]> {
    if (!ids.length) return [];
    const rows = await this.prisma.school.findMany({ where: { ...PUBLISHED, id: { in: ids } }, include: cardInclude(locale) });
    const byId = new Map(rows.map((r) => [r.id, toSchoolCard(r, locale)]));
    return ids.map((id) => byId.get(id)).filter((x): x is SchoolCard => !!x);
  }

  async findDetailBySlug(slug: string, locale: Locale): Promise<Omit<SchoolDetail, 'similarSchools'> | null> {
    const loc = { where: { locale: { in: [locale, 'vi'] as Locale[] } } };
    const row = await this.prisma.school.findFirst({
      where: { ...PUBLISHED, slug },
      include: {
        ...cardInclude(locale),
        programs: {
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }],
          include: { translations: loc, major: { include: { translations: loc } } },
        },
        scholarships: { orderBy: { sortOrder: 'asc' }, include: { translations: loc } },
        media: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!row) return null;
    const card = toSchoolCard(row, locale);
    const t = pickTranslation(row.translations, locale);
    const programs = row.programs
      .map((p) => {
        const pt = pickTranslation(p.translations, locale);
        const mt = p.major ? pickTranslation(p.major.translations, locale) : undefined;
        return {
          id: p.id, level: p.level as StudyLevel,
          major: p.major ? { id: p.major.id, name: mt?.name ?? p.major.slug } : null,
          name: pt?.name ?? '', description: pt?.description ?? null, notes: pt?.notes ?? null,
          tuitionAmount: p.tuitionAmount, tuitionCurrency: p.tuitionCurrency, tuitionPeriod: p.tuitionPeriod,
          annualTuitionKrw: p.annualTuitionKrw, topikMin: p.topikMin, durationMonths: p.durationMonths,
          intakes: p.intakes, instructionLanguage: p.instructionLanguage,
        };
      })
      .sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level));
    return {
      ...card,
      address: row.address, googleMapsUrl: row.googleMapsUrl, websiteUrl: row.websiteUrl,
      foundedYear: row.foundedYear, totalStudents: row.totalStudents, internationalStudents: row.internationalStudents,
      hasDormitory: row.hasDormitory, dormitoryFeeMin: row.dormitoryFeeMin, dormitoryFeeMax: row.dormitoryFeeMax,
      applicationFee: row.applicationFee,
      overview: t?.overview ?? null, admissionRequirements: t?.admissionRequirements ?? null,
      dormitoryInfo: t?.dormitoryInfo ?? null,
      highlights: t?.highlights ?? [],
      seoTitle: t?.seoTitle ?? null, seoDescription: t?.seoDescription ?? null,
      intakes: [...new Set(row.programs.flatMap((p) => p.intakes))],
      programs,
      scholarships: row.scholarships.map((s) => {
        const st = pickTranslation(s.translations, locale);
        return { id: s.id, name: st?.name ?? '', criteria: st?.criteria ?? null, benefit: st?.benefit ?? null, discountPercent: s.discountPercent };
      }),
      media: row.media.map((m) => ({ id: m.id, url: m.url, altText: m.altText })),
      updatedAt: row.updatedAt,
    };
  }

  async findSimilar(schoolId: string, regionId: string, topTier: string | null, limit: number, locale: Locale): Promise<SchoolCard[]> {
    const or: Prisma.SchoolWhereInput[] = [{ regionId }];
    if (topTier) or.push({ topTier: topTier as Prisma.SchoolWhereInput['topTier'] });
    const rows = await this.prisma.school.findMany({
      where: { ...PUBLISHED, id: { not: schoolId }, OR: or },
      include: cardInclude(locale),
      take: 20,
    });
    // both same region AND same tier first, then same region, then same tier
    const score = (r: (typeof rows)[number]) => (r.regionId === regionId ? 2 : 0) + (topTier && r.topTier === topTier ? 1 : 0);
    return rows.sort((a, b) => score(b) - score(a) || a.sortOrder - b.sortOrder).slice(0, limit).map((r) => toSchoolCard(r, locale));
  }

  async findCompareColumns(slugs: string[], locale: Locale): Promise<SchoolCompareColumn[]> {
    const rows = await this.prisma.school.findMany({
      where: { ...PUBLISHED, slug: { in: slugs } },
      include: {
        ...cardInclude(locale),
        programs: { where: { isActive: true }, select: { level: true, annualTuitionKrw: true, topikMin: true, intakes: true } },
        _count: { select: { scholarships: true } },
      },
    });
    return rows.map((r) => {
      const tuitionByLevel: Partial<Record<StudyLevel, number>> = {};
      const topikByLevel: Partial<Record<StudyLevel, number>> = {};
      for (const p of r.programs) {
        const lv = p.level as StudyLevel;
        tuitionByLevel[lv] = Math.min(tuitionByLevel[lv] ?? Infinity, p.annualTuitionKrw);
        topikByLevel[lv] = Math.min(topikByLevel[lv] ?? Infinity, p.topikMin);
      }
      const card = toSchoolCard(r, locale);
      return {
        school: { ...card, highlights: pickTranslation(r.translations, locale)?.highlights ?? [] },
        foundedYear: r.foundedYear, totalStudents: r.totalStudents, internationalStudents: r.internationalStudents,
        levels: card.levels, tuitionByLevel, topikByLevel,
        intakes: [...new Set(r.programs.flatMap((p) => p.intakes))],
        hasDormitory: r.hasDormitory, dormitoryFeeMin: r.dormitoryFeeMin, dormitoryFeeMax: r.dormitoryFeeMax,
        scholarshipCount: r._count.scholarships,
      };
    });
  }
}
