import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { SiteSettings } from '../domain/site-settings';
import { SiteSettingsRecord, SiteSettingsRepository } from '../application/site-settings';

const ROW_ID = 1;

@Injectable()
export class PrismaSiteSettingsRepository implements SiteSettingsRepository {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  async get(): Promise<SiteSettingsRecord | null> {
    const r = await this.txHost.tx.siteSetting.findUnique({ where: { id: ROW_ID } });
    if (!r) return null;
    return {
      hotline: r.hotline, email: r.email, hours: r.hours, address: r.address, license: r.license,
      zalo: r.zalo, messenger: r.messenger, facebook: r.facebook, kakao: r.kakao,
      heroStats: r.heroStats, bandStats: r.bandStats, updatedAt: r.updatedAt,
    };
  }

  async save(s: SiteSettings, actorId: string): Promise<void> {
    const data = { ...s, updatedBy: actorId };
    await this.txHost.tx.siteSetting.upsert({ where: { id: ROW_ID }, create: { id: ROW_ID, ...data }, update: data });
  }
}
