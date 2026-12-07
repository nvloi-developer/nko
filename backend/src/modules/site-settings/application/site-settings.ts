import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Actor } from '../../../shared/domain/actor';
import { AuditAction } from '../../../shared/domain/constants/enums';
import { CACHE_TAGS } from '../../../shared/domain/constants/cache-tags';
import { NotFoundError } from '../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { CONTENT_REVALIDATOR, ContentRevalidator } from '../../../shared/application/ports/content-revalidator.port';
import { SiteSettings, validateSiteSettings } from '../domain/site-settings';

export const SITE_SETTINGS_REPOSITORY = Symbol('SITE_SETTINGS_REPOSITORY');

export interface SiteSettingsRecord extends SiteSettings {
  updatedAt: Date;
}

export interface SiteSettingsRepository {
  get(): Promise<SiteSettingsRecord | null>;
  save(s: SiteSettings, actorId: string): Promise<void>;
}

const valuesOf = (s: SiteSettings): Record<string, unknown> => ({
  hotline: s.hotline, email: s.email, hours: s.hours, address: s.address, license: s.license,
  zalo: s.zalo, messenger: s.messenger, facebook: s.facebook, kakao: s.kakao,
  heroStats: s.heroStats, bandStats: s.bandStats,
});

@Injectable()
export class GetSiteSettingsUseCase {
  constructor(@Inject(SITE_SETTINGS_REPOSITORY) private readonly repo: SiteSettingsRepository) {}
  async execute(): Promise<SiteSettingsRecord> {
    const s = await this.repo.get();
    if (!s) throw new NotFoundError('site_settings');
    return s;
  }
}

@Injectable()
export class UpdateSiteSettingsUseCase {
  constructor(
    @Inject(SITE_SETTINGS_REPOSITORY) private readonly repo: SiteSettingsRepository,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CONTENT_REVALIDATOR) private readonly revalidator: ContentRevalidator,
  ) {}

  async execute(input: SiteSettings, actor: Actor): Promise<void> {
    await this.persist(validateSiteSettings(input), actor);
    await this.revalidator.revalidate([CACHE_TAGS.siteSettings]);
  }

  @Transactional()
  private async persist(s: SiteSettings, actor: Actor): Promise<void> {
    const before = await this.repo.get();
    await this.repo.save(s, actor.id);
    await this.audit.record({
      actor, action: AuditAction.UPDATE, resource: 'setting', resourceId: '1', summary: 'Sửa cấu hình website',
      before: before ? valuesOf(before) : null, after: valuesOf(s),
    });
  }
}
