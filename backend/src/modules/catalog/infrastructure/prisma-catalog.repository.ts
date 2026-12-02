import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Locale } from '../../../shared/domain/constants/enums';
import { mapPrismaError, PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { CatalogItemProps, CatalogKind } from '../domain/catalog-item';
import { CatalogItemRecord, CatalogRepository } from '../application/catalog.repository';

/** One adapter for both catalog tables; the `kind` picks the Prisma delegate. */
@Injectable()
export class PrismaCatalogRepository implements CatalogRepository {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  async list(kind: CatalogKind, opts: { includeInactive: boolean }): Promise<CatalogItemRecord[]> {
    const where = { deletedAt: null, ...(opts.includeInactive ? {} : { isActive: true }) };
    const tx = this.txHost.tx;
    if (kind === 'region') {
      const rows = await tx.region.findMany({
        where, orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
        include: { translations: true, _count: { select: { schools: { where: { deletedAt: null } } } } },
      });
      return rows.map((r) => ({
        id: r.id, key: r.code, sortOrder: r.sortOrder, isActive: r.isActive, updatedAt: r.updatedAt,
        translations: r.translations.map((t) => ({ locale: t.locale as Locale, name: t.name })),
        schoolCount: r._count.schools,
      }));
    }
    const rows = await tx.major.findMany({
      where, orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
      include: { translations: true, programs: { select: { schoolId: true }, where: { school: { deletedAt: null } } } },
    });
    return rows.map((m) => ({
      id: m.id, key: m.slug, sortOrder: m.sortOrder, isActive: m.isActive, updatedAt: m.updatedAt,
      translations: m.translations.map((t) => ({ locale: t.locale as Locale, name: t.name })),
      schoolCount: new Set(m.programs.map((p) => p.schoolId)).size,
    }));
  }

  async findById(kind: CatalogKind, id: string): Promise<CatalogItemRecord | null> {
    const all = await this.list(kind, { includeInactive: true });
    return all.find((i) => i.id === id) ?? null;
  }

  async create(kind: CatalogKind, props: CatalogItemProps): Promise<string> {
    const translations = { create: props.translations.map((t) => ({ locale: t.locale, name: t.name })) };
    const base = { sortOrder: props.sortOrder, isActive: props.isActive, translations };
    try {
      const row =
        kind === 'region'
          ? await this.txHost.tx.region.create({ data: { code: props.key, ...base } })
          : await this.txHost.tx.major.create({ data: { slug: props.key, ...base } });
      return row.id;
    } catch (e) {
      mapPrismaError(e, kind === 'region' ? 'REGION_CODE_EXISTS' : 'MAJOR_SLUG_EXISTS', kind);
    }
  }

  async update(kind: CatalogKind, id: string, props: CatalogItemProps): Promise<void> {
    const tx = this.txHost.tx;
    try {
      if (kind === 'region') {
        await tx.region.update({ where: { id }, data: { code: props.key, sortOrder: props.sortOrder, isActive: props.isActive } });
        await tx.regionTranslation.deleteMany({ where: { regionId: id } });
        await tx.regionTranslation.createMany({ data: props.translations.map((t) => ({ regionId: id, locale: t.locale, name: t.name })) });
      } else {
        await tx.major.update({ where: { id }, data: { slug: props.key, sortOrder: props.sortOrder, isActive: props.isActive } });
        await tx.majorTranslation.deleteMany({ where: { majorId: id } });
        await tx.majorTranslation.createMany({ data: props.translations.map((t) => ({ majorId: id, locale: t.locale, name: t.name })) });
      }
    } catch (e) {
      mapPrismaError(e, kind === 'region' ? 'REGION_CODE_EXISTS' : 'MAJOR_SLUG_EXISTS', kind);
    }
  }

  async softDelete(kind: CatalogKind, id: string): Promise<void> {
    const data = { deletedAt: new Date(), isActive: false };
    if (kind === 'region') await this.txHost.tx.region.update({ where: { id }, data });
    else await this.txHost.tx.major.update({ where: { id }, data });
  }
}
