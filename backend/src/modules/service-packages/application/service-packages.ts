import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Actor } from '../../../shared/domain/actor';
import { AuditAction, Locale, Track } from '../../../shared/domain/constants/enums';
import { CACHE_TAGS } from '../../../shared/domain/constants/cache-tags';
import { NotFoundError } from '../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { CONTENT_REVALIDATOR, ContentRevalidator } from '../../../shared/application/ports/content-revalidator.port';
import { ServicePackageProps, validateServicePackage } from '../domain/service-package';

export const SERVICE_PACKAGE_REPOSITORY = Symbol('SERVICE_PACKAGE_REPOSITORY');

export interface PublicServicePackage {
  id: string;
  code: string;
  track: Track;
  isHighlighted: boolean;
  name: string;
  subtitle: string | null;
  badge: string | null;
  /** Line under the button (e.g. "Tư vấn & đánh giá hồ sơ miễn phí"); null = hidden. */
  footnote: string | null;
  items: string[];
}

export interface ServicePackageRecord extends ServicePackageProps {
  id: string;
  updatedAt: Date;
}

export interface ServicePackageRepository {
  listPublished(track: Track | undefined, locale: Locale): Promise<PublicServicePackage[]>;
  listAll(track?: Track): Promise<ServicePackageRecord[]>;
  findById(id: string): Promise<ServicePackageRecord | null>;
  create(p: ServicePackageProps, actorId: string): Promise<string>;
  update(id: string, p: ServicePackageProps, actorId: string): Promise<void>;
  softDelete(id: string, actorId: string): Promise<void>;
}

const snapshot = (p: ServicePackageProps) => ({
  code: p.code, track: p.track, isHighlighted: p.isHighlighted, isPublished: p.isPublished, sortOrder: p.sortOrder,
  names: Object.fromEntries(p.translations.map((t) => [t.locale, t.name])),
  items: p.items.map((i) => i.translations.find((t) => t.locale === 'vi')?.content ?? ''),
});

@Injectable()
export class ListServicePackagesUseCase {
  constructor(@Inject(SERVICE_PACKAGE_REPOSITORY) private readonly repo: ServicePackageRepository) {}
  execute(track: Track | undefined, locale: Locale): Promise<PublicServicePackage[]> {
    return this.repo.listPublished(track, locale);
  }
}

@Injectable()
export class AdminServicePackagesUseCase {
  constructor(
    @Inject(SERVICE_PACKAGE_REPOSITORY) private readonly repo: ServicePackageRepository,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CONTENT_REVALIDATOR) private readonly revalidator: ContentRevalidator,
  ) {}

  list(track?: Track): Promise<ServicePackageRecord[]> {
    return this.repo.listAll(track);
  }

  async get(id: string): Promise<ServicePackageRecord> {
    const p = await this.repo.findById(id);
    if (!p) throw new NotFoundError('service_package', id);
    return p;
  }

  async create(input: ServicePackageProps, actor: Actor): Promise<string> {
    const id = await this.persistCreate(validateServicePackage(input), actor);
    await this.revalidator.revalidate([CACHE_TAGS.servicePackages]);
    return id;
  }

  async update(id: string, input: ServicePackageProps, actor: Actor): Promise<void> {
    await this.persistUpdate(id, validateServicePackage(input), actor);
    await this.revalidator.revalidate([CACHE_TAGS.servicePackages]);
  }

  async remove(id: string, actor: Actor): Promise<void> {
    await this.persistDelete(id, actor);
    await this.revalidator.revalidate([CACHE_TAGS.servicePackages]);
  }

  @Transactional()
  private async persistCreate(p: ServicePackageProps, actor: Actor): Promise<string> {
    const id = await this.repo.create(p, actor.id);
    await this.audit.record({ actor, action: AuditAction.CREATE, resource: 'service_package', resourceId: id, summary: `Tạo gói ${p.code}`, after: snapshot(p) });
    return id;
  }

  @Transactional()
  private async persistUpdate(id: string, p: ServicePackageProps, actor: Actor): Promise<void> {
    const before = await this.get(id);
    await this.repo.update(id, p, actor.id);
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'service_package', resourceId: id, summary: `Sửa gói ${p.code}`, before: snapshot(before), after: snapshot(p) });
  }

  @Transactional()
  private async persistDelete(id: string, actor: Actor): Promise<void> {
    const before = await this.get(id);
    await this.repo.softDelete(id, actor.id);
    await this.audit.record({ actor, action: AuditAction.DELETE, resource: 'service_package', resourceId: id, summary: `Xoá gói ${before.code}`, before: snapshot(before) });
  }
}
