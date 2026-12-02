import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Actor } from '../../../../shared/domain/actor';
import { AuditAction } from '../../../../shared/domain/constants/enums';
import { CACHE_TAGS } from '../../../../shared/domain/constants/cache-tags';
import { NotFoundError } from '../../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../../shared/application/ports/audit-logger.port';
import { CLOCK, Clock } from '../../../../shared/application/ports/clock.port';
import { CONTENT_REVALIDATOR, ContentRevalidator } from '../../../../shared/application/ports/content-revalidator.port';
import { Paginated } from '../../../../shared/application/paginated';
import { schoolAuditSnapshot, SchoolProps, validateSchool } from '../../domain/school';
import { AdminSchoolQuery, SCHOOL_WRITER, SchoolRecord, SchoolWriter } from '../school.ports';
import { AdminSchoolListItem } from '../school.read-models';

@Injectable()
export class ListAdminSchoolsUseCase {
  constructor(@Inject(SCHOOL_WRITER) private readonly schools: SchoolWriter) {}
  execute(query: AdminSchoolQuery): Promise<Paginated<AdminSchoolListItem>> {
    return this.schools.list(query);
  }
}

@Injectable()
export class GetAdminSchoolUseCase {
  constructor(@Inject(SCHOOL_WRITER) private readonly schools: SchoolWriter) {}
  async execute(id: string): Promise<SchoolRecord> {
    const s = await this.schools.findById(id);
    if (!s) throw new NotFoundError('school', id);
    return s;
  }
}

/** Create / update / delete / feature — each one transaction incl. audit log, cache purge after commit. */
@Injectable()
export class ManageSchoolUseCase {
  constructor(
    @Inject(SCHOOL_WRITER) private readonly schools: SchoolWriter,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CONTENT_REVALIDATOR) private readonly revalidator: ContentRevalidator,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async create(input: SchoolProps, actor: Actor): Promise<string> {
    const props = validateSchool(input, this.clock.now().getFullYear());
    const id = await this.persistCreate(props, actor);
    await this.revalidator.revalidate([CACHE_TAGS.schools]);
    return id;
  }

  async update(id: string, input: SchoolProps, actor: Actor): Promise<void> {
    const props = validateSchool(input, this.clock.now().getFullYear());
    await this.persistUpdate(id, props, actor);
    await this.revalidator.revalidate([CACHE_TAGS.schools]);
  }

  async remove(id: string, actor: Actor): Promise<void> {
    await this.persistDelete(id, actor);
    await this.revalidator.revalidate([CACHE_TAGS.schools]);
  }

  async setFeatured(id: string, isFeatured: boolean, featuredOrder: number | null, actor: Actor): Promise<void> {
    await this.persistFeatured(id, isFeatured, isFeatured ? featuredOrder : null, actor);
    await this.revalidator.revalidate([CACHE_TAGS.schools]);
  }

  @Transactional()
  private async persistCreate(props: SchoolProps, actor: Actor): Promise<string> {
    const id = await this.schools.create(props, actor.id);
    await this.audit.record({
      actor, action: AuditAction.CREATE, resource: 'school', resourceId: id,
      summary: `Tạo trường ${props.translations.find((t) => t.locale === 'vi')?.name ?? props.slug}`,
      after: schoolAuditSnapshot(props),
    });
    return id;
  }

  @Transactional()
  private async persistUpdate(id: string, props: SchoolProps, actor: Actor): Promise<void> {
    const before = await this.schools.findById(id);
    if (!before) throw new NotFoundError('school', id);
    await this.schools.update(id, props, actor.id);
    await this.audit.record({
      actor, action: before.status !== props.status ? AuditAction.STATUS_CHANGE : AuditAction.UPDATE,
      resource: 'school', resourceId: id,
      summary: `Sửa trường ${props.translations.find((t) => t.locale === 'vi')?.name ?? props.slug}`,
      before: schoolAuditSnapshot(before), after: schoolAuditSnapshot(props),
    });
  }

  @Transactional()
  private async persistDelete(id: string, actor: Actor): Promise<void> {
    const before = await this.schools.findById(id);
    if (!before) throw new NotFoundError('school', id);
    await this.schools.softDelete(id, actor.id);
    await this.audit.record({
      actor, action: AuditAction.DELETE, resource: 'school', resourceId: id,
      summary: `Xoá trường ${before.translations.find((t) => t.locale === 'vi')?.name ?? before.slug}`,
      before: schoolAuditSnapshot(before),
    });
  }

  @Transactional()
  private async persistFeatured(id: string, isFeatured: boolean, featuredOrder: number | null, actor: Actor): Promise<void> {
    const before = await this.schools.findById(id);
    if (!before) throw new NotFoundError('school', id);
    await this.schools.setFeatured(id, isFeatured, featuredOrder, actor.id);
    await this.audit.record({
      actor, action: AuditAction.UPDATE, resource: 'school', resourceId: id,
      summary: `${isFeatured ? 'Bật' : 'Tắt'} nổi bật trường ${before.slug}`,
      before: { isFeatured: before.isFeatured, featuredOrder: before.featuredOrder ?? null },
      after: { isFeatured, featuredOrder },
    });
  }
}
