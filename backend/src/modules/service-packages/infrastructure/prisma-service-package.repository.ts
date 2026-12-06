import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Locale, Track } from '../../../shared/domain/constants/enums';
import { pickTranslation } from '../../../shared/domain/translation';
import { mapPrismaError, PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { ServicePackageProps } from '../domain/service-package';
import { PublicServicePackage, ServicePackageRecord, ServicePackageRepository } from '../application/service-packages';

const fullInclude = {
  translations: true,
  items: { orderBy: { sortOrder: 'asc' as const }, include: { translations: true } },
};

@Injectable()
export class PrismaServicePackageRepository implements ServicePackageRepository {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  async listPublished(track: Track | undefined, locale: Locale): Promise<PublicServicePackage[]> {
    const rows = await this.txHost.tx.servicePackage.findMany({
      where: { deletedAt: null, isPublished: true, ...(track ? { track } : {}) },
      orderBy: [{ track: 'asc' }, { sortOrder: 'asc' }],
      include: fullInclude,
    });
    return rows.map((r) => {
      const t = pickTranslation(r.translations, locale);
      return {
        id: r.id, code: r.code, track: r.track, isHighlighted: r.isHighlighted,
        name: t?.name ?? r.code, subtitle: t?.subtitle ?? null, badge: t?.badge ?? null, footnote: t?.footnote ?? null,
        items: r.items.map((i) => pickTranslation(i.translations, locale)?.content ?? '').filter(Boolean),
      };
    });
  }

  async listAll(track?: Track): Promise<ServicePackageRecord[]> {
    const rows = await this.txHost.tx.servicePackage.findMany({
      where: { deletedAt: null, ...(track ? { track } : {}) },
      orderBy: [{ track: 'asc' }, { sortOrder: 'asc' }],
      include: fullInclude,
    });
    return rows.map((r) => this.toRecord(r));
  }

  async findById(id: string): Promise<ServicePackageRecord | null> {
    const r = await this.txHost.tx.servicePackage.findFirst({ where: { id, deletedAt: null }, include: fullInclude });
    return r ? this.toRecord(r) : null;
  }

  private toRecord(r: {
    id: string; code: string; track: Track; isHighlighted: boolean; isPublished: boolean; sortOrder: number; updatedAt: Date;
    translations: { locale: string; name: string; subtitle: string | null; badge: string | null; footnote: string | null }[];
    items: { translations: { locale: string; content: string }[] }[];
  }): ServicePackageRecord {
    return {
      id: r.id, code: r.code, track: r.track, isHighlighted: r.isHighlighted, isPublished: r.isPublished, sortOrder: r.sortOrder,
      updatedAt: r.updatedAt,
      translations: r.translations.map((t) => ({ locale: t.locale as Locale, name: t.name, subtitle: t.subtitle, badge: t.badge, footnote: t.footnote })),
      items: r.items.map((i) => ({ translations: i.translations.map((t) => ({ locale: t.locale as Locale, content: t.content })) })),
    };
  }

  async create(p: ServicePackageProps, actorId: string): Promise<string> {
    try {
      const row = await this.txHost.tx.servicePackage.create({
        data: {
          code: p.code, track: p.track, isHighlighted: p.isHighlighted, isPublished: p.isPublished, sortOrder: p.sortOrder,
          createdBy: actorId, updatedBy: actorId,
          translations: { create: p.translations.map((t) => ({ locale: t.locale, name: t.name, subtitle: t.subtitle ?? null, badge: t.badge ?? null, footnote: t.footnote ?? null })) },
        },
      });
      await this.writeItems(row.id, p);
      return row.id;
    } catch (e) {
      mapPrismaError(e, 'SERVICE_PACKAGE_CODE_EXISTS', 'service_package');
    }
  }

  async update(id: string, p: ServicePackageProps, actorId: string): Promise<void> {
    const tx = this.txHost.tx;
    try {
      await tx.servicePackage.update({
        where: { id },
        data: { code: p.code, track: p.track, isHighlighted: p.isHighlighted, isPublished: p.isPublished, sortOrder: p.sortOrder, updatedBy: actorId },
      });
    } catch (e) {
      mapPrismaError(e, 'SERVICE_PACKAGE_CODE_EXISTS', 'service_package');
    }
    await tx.servicePackageTranslation.deleteMany({ where: { packageId: id } });
    await tx.servicePackageTranslation.createMany({
      data: p.translations.map((t) => ({ packageId: id, locale: t.locale, name: t.name, subtitle: t.subtitle ?? null, badge: t.badge ?? null, footnote: t.footnote ?? null })),
    });
    await tx.servicePackageItem.deleteMany({ where: { packageId: id } });
    await this.writeItems(id, p);
  }

  private async writeItems(packageId: string, p: ServicePackageProps): Promise<void> {
    for (const [index, item] of p.items.entries()) {
      await this.txHost.tx.servicePackageItem.create({
        data: { packageId, sortOrder: index, translations: { create: item.translations.map((t) => ({ locale: t.locale, content: t.content.trim() })) } },
      });
    }
  }

  async softDelete(id: string, actorId: string): Promise<void> {
    await this.txHost.tx.servicePackage.update({
      where: { id },
      data: { deletedAt: new Date(), isPublished: false, updatedBy: actorId, code: `DELETED_${id.slice(0, 8).toUpperCase()}_${Date.now()}` },
    });
  }
}
