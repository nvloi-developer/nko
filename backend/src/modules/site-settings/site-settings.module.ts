import { Module } from '@nestjs/common';
import { GetSiteSettingsUseCase, SITE_SETTINGS_REPOSITORY, UpdateSiteSettingsUseCase } from './application/site-settings';
import { PrismaSiteSettingsRepository } from './infrastructure/prisma-site-settings.repository';
import { AdminSiteSettingsController, PublicSiteSettingsController } from './presentation/site-settings.controllers';

@Module({
  controllers: [PublicSiteSettingsController, AdminSiteSettingsController],
  providers: [
    { provide: SITE_SETTINGS_REPOSITORY, useClass: PrismaSiteSettingsRepository },
    GetSiteSettingsUseCase,
    UpdateSiteSettingsUseCase,
  ],
})
export class SiteSettingsModule {}
