import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Prisma } from '@prisma/client';
import { Locale, StudyLevel } from '../../../shared/domain/constants/enums';

import { Paginated } from '../../../shared/application/paginated';
import { mapPrismaError, PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { SchoolProps } from '../domain/school';
import { AdminSchoolQuery, SchoolRecord, SchoolWriter } from '../application/school.ports';
import { AdminSchoolListItem } from '../application/school.read-models';

const scalarData = (p: SchoolProps) => ({
  slug: p.slug, koreanName: p.koreanName.trim(), regionId: p.regionId, city: p.city ?? null, address: p.address ?? null,
  googleMapsUrl: p.googleMapsUrl ?? null, websiteUrl: p.websiteUrl ?? null, ownership: p.ownership ?? null,
  foundedYear: p.foundedYear ?? null, topTier: p.topTier ?? null, totalStudents: p.totalStudents ?? null,
  internationalStudents: p.internationalStudents ?? null, hasDormitory: p.hasDormitory,
  dormitoryFeeMin: p.dormitoryFeeMin ?? null, dormitoryFeeMax: p.dormitoryFeeMax ?? null,
  applicationFee: p.applicationFee ?? null, logoUrl: p.logoUrl ?? null, coverUrl: p.coverUrl ?? null,
  isFeatured: p.isFeatured, featuredOrder: p.featuredOrder ?? null, status: p.status, sortOrder: p.sortOrder,
});

@Injectable()
export class PrismaSchoolWriter implements SchoolWriter {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  private get tx() {
    return this.txHost.tx;
  }

  async list(q: AdminSchoolQuery): Promise<Paginated<AdminSchoolListItem>> {
    const where: Prisma.SchoolWhereInput = { deletedAt: null };
    if (q.status) where.status = q.status;
    if (q.regionId) where.regionId = q.regionId;
    if (q.topTier !== undefined) where.topTier = q.topTier === 'NONE' ? null : q.topTier;
    if (q.isFeatured !== undefined) where.isFeatured = q.isFeatured;
    if (q.keyword?.trim()) {
      const k = q.keyword.trim();
      where.OR = [
        { slug: { contains: k, mode: 'insensitive' } },
        { koreanName: { contains: k, mode: 'insensitive' } },
        { translations: { some: { name: { contains: k, mode: 'insensitive' } } } },
      ];
    }
    const [total, rows] = await Promise.all([
      this.tx.school.count({ where }),
      this.tx.school.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        include: {
          translations: { where: { locale: 'vi' } },
          region: { include: { translations: { where: { locale: 'vi' } } } },
          _count: { select: { programs: true } },
        },
      }),
    ]);
    return {
      total, page: q.page, pageSize: q.pageSize,
      items: rows.map((r) => ({
        id: r.id, slug: r.slug, name: r.translations[0]?.name ?? r.koreanName, koreanName: r.koreanName,
        regionName: r.region.translations[0]?.name ?? r.region.code, topTier: r.topTier, status: r.status,
        isFeatured: r.isFeatured, featuredOrder: r.featuredOrder, programCount: r._count.programs, updatedAt: r.updatedAt,
      })),
    };
  }

  async findById(id: string): Promise<SchoolRecord | null> {
    const r = await this.tx.school.findFirst({
      where: { id, deletedAt: null },
      include: {
        translations: true,
        programs: { orderBy: { sortOrder: 'asc' }, include: { translations: true } },
        scholarships: { orderBy: { sortOrder: 'asc' }, include: { translations: true } },
        media: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!r) return null;
    return {
      id: r.id, updatedAt: r.updatedAt,
      slug: r.slug, koreanName: r.koreanName, regionId: r.regionId, city: r.city, address: r.address,
      googleMapsUrl: r.googleMapsUrl, websiteUrl: r.websiteUrl, ownership: r.ownership, foundedYear: r.foundedYear,
      topTier: r.topTier, totalStudents: r.totalStudents, internationalStudents: r.internationalStudents,
      hasDormitory: r.hasDormitory, dormitoryFeeMin: r.dormitoryFeeMin, dormitoryFeeMax: r.dormitoryFeeMax,
      applicationFee: r.applicationFee, logoUrl: r.logoUrl, coverUrl: r.coverUrl, isFeatured: r.isFeatured,
      featuredOrder: r.featuredOrder, status: r.status, sortOrder: r.sortOrder,
      translations: r.translations.map((t) => ({
        locale: t.locale as Locale, name: t.name, shortDescription: t.shortDescription, overview: t.overview,
        highlights: t.highlights, admissionRequirements: t.admissionRequirements, dormitoryInfo: t.dormitoryInfo,
        seoTitle: t.seoTitle, seoDescription: t.seoDescription,
      })),
      programs: r.programs.map((p) => ({
        id: p.id, level: p.level as StudyLevel, majorId: p.majorId, tuitionAmount: p.tuitionAmount, tuitionPeriod: p.tuitionPeriod,
        topikMin: p.topikMin, durationMonths: p.durationMonths, intakes: p.intakes, instructionLanguage: p.instructionLanguage,
        isActive: p.isActive, sortOrder: p.sortOrder,
        translations: p.translations.map((t) => ({ locale: t.locale as Locale, name: t.name, description: t.description, notes: t.notes })),
      })),
      scholarships: r.scholarships.map((s) => ({
        discountPercent: s.discountPercent, sortOrder: s.sortOrder,
        translations: s.translations.map((t) => ({ locale: t.locale as Locale, name: t.name, criteria: t.criteria, benefit: t.benefit })),
      })),
      media: r.media.map((m) => ({ url: m.url, altText: m.altText, sortOrder: m.sortOrder })),
    };
  }

  async create(p: SchoolProps, actorId: string): Promise<string> {
    try {
      const row = await this.tx.school.create({
        data: {
          ...scalarData(p), createdBy: actorId, updatedBy: actorId,
          publishedAt: p.status === 'PUBLISHED' ? new Date() : null,
          translations: { create: p.translations.map(({ locale, ...t }) => ({ locale, ...t })) },
        },
      });
      await this.writeChildren(row.id, p);
      return row.id;
    } catch (e) {
      mapPrismaError(e, 'SCHOOL_SLUG_EXISTS', 'school');
    }
  }

  async update(id: string, p: SchoolProps, actorId: string): Promise<void> {
    const current = await this.tx.school.findUniqueOrThrow({ where: { id }, select: { publishedAt: true } });
    try {
      await this.tx.school.update({
        where: { id },
        data: {
          ...scalarData(p), updatedBy: actorId,
          publishedAt: p.status === 'PUBLISHED' ? current.publishedAt ?? new Date() : current.publishedAt,
        },
      });
    } catch (e) {
      mapPrismaError(e, 'SCHOOL_SLUG_EXISTS', 'school');
    }
    // Replace child sets atomically (same transaction). Programs keep their id when sent back,
    // so lead history / analytics links are not affected (they reference schools, not programs).
    await this.tx.schoolTranslation.deleteMany({ where: { schoolId: id } });
    await this.tx.schoolTranslation.createMany({ data: p.translations.map((t) => ({ ...t, schoolId: id })) });
    await this.tx.schoolProgram.deleteMany({ where: { schoolId: id } });
    await this.tx.schoolScholarship.deleteMany({ where: { schoolId: id } });
    await this.tx.schoolMedia.deleteMany({ where: { schoolId: id } });
    await this.writeChildren(id, p);
  }

  private async writeChildren(schoolId: string, p: SchoolProps): Promise<void> {
    for (const prog of p.programs) {
      await this.tx.schoolProgram.create({
        data: {
          ...(prog.id ? { id: prog.id } : {}),
          schoolId, level: prog.level, majorId: prog.majorId, tuitionAmount: prog.tuitionAmount, tuitionPeriod: prog.tuitionPeriod,
          topikMin: prog.topikMin, durationMonths: prog.durationMonths ?? null, intakes: prog.intakes,
          instructionLanguage: prog.instructionLanguage, isActive: prog.isActive, sortOrder: prog.sortOrder,
          translations: { create: prog.translations.filter((t) => t.name.trim()).map((t) => ({ locale: t.locale, name: t.name.trim(), description: t.description ?? null, notes: t.notes ?? null })) },
        },
      });
    }
    for (const s of p.scholarships) {
      await this.tx.schoolScholarship.create({
        data: {
          schoolId, discountPercent: s.discountPercent ?? null, sortOrder: s.sortOrder,
          translations: { create: s.translations.filter((t) => t.name.trim()).map((t) => ({ locale: t.locale, name: t.name.trim(), criteria: t.criteria ?? null, benefit: t.benefit ?? null })) },
        },
      });
    }
    if (p.media.length) {
      await this.tx.schoolMedia.createMany({ data: p.media.map((m) => ({ schoolId, url: m.url, altText: m.altText ?? null, sortOrder: m.sortOrder })) });
    }
  }

  async softDelete(id: string, actorId: string): Promise<void> {
    await this.tx.school.update({
      where: { id },
      // free the slug so it can be reused, and drop from the featured list
      data: { deletedAt: new Date(), updatedBy: actorId, isFeatured: false, featuredOrder: null, status: 'ARCHIVED', slug: `${id}-deleted` },
    });
  }

  async setFeatured(id: string, isFeatured: boolean, featuredOrder: number | null, actorId: string): Promise<void> {
    await this.tx.school.update({ where: { id }, data: { isFeatured, featuredOrder, updatedBy: actorId } });
  }
}

