import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Actor } from '../../../../shared/domain/actor';
import { AuditAction } from '../../../../shared/domain/constants/enums';
import { CACHE_TAGS } from '../../../../shared/domain/constants/cache-tags';
import { ConflictError, NotFoundError } from '../../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../../shared/application/ports/audit-logger.port';
import { CONTENT_REVALIDATOR, ContentRevalidator } from '../../../../shared/application/ports/content-revalidator.port';
import { CatalogItemProps, CatalogKind, validateCatalogItem } from '../../domain/catalog-item';
import { CATALOG_REPOSITORY, CatalogItemRecord, CatalogRepository } from '../catalog.repository';

const snapshot = (p: CatalogItemProps) => ({
  key: p.key,
  sortOrder: p.sortOrder,
  isActive: p.isActive,
  names: Object.fromEntries(p.translations.map((t) => [t.locale, t.name])),
});

@Injectable()
export class ListCatalogItemsUseCase {
  constructor(@Inject(CATALOG_REPOSITORY) private readonly repo: CatalogRepository) {}
  execute(kind: CatalogKind, includeInactive = true): Promise<CatalogItemRecord[]> {
    return this.repo.list(kind, { includeInactive });
  }
}

@Injectable()
export class GetCatalogItemUseCase {
  constructor(@Inject(CATALOG_REPOSITORY) private readonly repo: CatalogRepository) {}
  async execute(kind: CatalogKind, id: string): Promise<CatalogItemRecord> {
    const item = await this.repo.findById(kind, id);
    if (!item) throw new NotFoundError(kind, id);
    return item;
  }
}

@Injectable()
export class SaveCatalogItemUseCase {
  constructor(
    @Inject(CATALOG_REPOSITORY) private readonly repo: CatalogRepository,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CONTENT_REVALIDATOR) private readonly revalidator: ContentRevalidator,
  ) {}

  async create(kind: CatalogKind, input: CatalogItemProps, actor: Actor): Promise<string> {
    const id = await this.persistCreate(kind, validateCatalogItem(kind, input), actor);
    await this.revalidator.revalidate([CACHE_TAGS.catalog, CACHE_TAGS.schools]);
    return id;
  }

  async update(kind: CatalogKind, id: string, input: CatalogItemProps, actor: Actor): Promise<void> {
    await this.persistUpdate(kind, id, validateCatalogItem(kind, input), actor);
    await this.revalidator.revalidate([CACHE_TAGS.catalog, CACHE_TAGS.schools]);
  }

  @Transactional()
  private async persistCreate(kind: CatalogKind, props: CatalogItemProps, actor: Actor): Promise<string> {
    const id = await this.repo.create(kind, props);
    await this.audit.record({
      actor, action: AuditAction.CREATE, resource: kind, resourceId: id,
      summary: `Tạo ${kind === 'region' ? 'khu vực' : 'ngành'} ${props.key}`, after: snapshot(props),
    });
    return id;
  }

  @Transactional()
  private async persistUpdate(kind: CatalogKind, id: string, props: CatalogItemProps, actor: Actor): Promise<void> {
    const before = await this.repo.findById(kind, id);
    if (!before) throw new NotFoundError(kind, id);
    await this.repo.update(kind, id, props);
    await this.audit.record({
      actor, action: AuditAction.UPDATE, resource: kind, resourceId: id,
      summary: `Sửa ${kind === 'region' ? 'khu vực' : 'ngành'} ${props.key}`, before: snapshot(before), after: snapshot(props),
    });
  }
}

@Injectable()
export class DeleteCatalogItemUseCase {
  constructor(
    @Inject(CATALOG_REPOSITORY) private readonly repo: CatalogRepository,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CONTENT_REVALIDATOR) private readonly revalidator: ContentRevalidator,
  ) {}

  async execute(kind: CatalogKind, id: string, actor: Actor): Promise<void> {
    await this.persist(kind, id, actor);
    await this.revalidator.revalidate([CACHE_TAGS.catalog, CACHE_TAGS.schools]);
  }

  @Transactional()
  private async persist(kind: CatalogKind, id: string, actor: Actor): Promise<void> {
    const item = await this.repo.findById(kind, id);
    if (!item) throw new NotFoundError(kind, id);
    // Regions are referenced by schools (required FK); refuse instead of orphaning published schools.
    if (kind === 'region' && item.schoolCount > 0) {
      throw new ConflictError('REGION_IN_USE', 'Region still has schools');
    }
    await this.repo.softDelete(kind, id);
    await this.audit.record({
      actor, action: AuditAction.DELETE, resource: kind, resourceId: id,
      summary: `Xoá ${kind === 'region' ? 'khu vực' : 'ngành'} ${item.key}`, before: snapshot(item),
    });
  }
}
