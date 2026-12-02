import { Module } from '@nestjs/common';
import { ANALYTICS_STORE, DashboardUseCase, TrackAnalyticsEventUseCase } from './application/analytics.use-cases';
import { PrismaAnalyticsStore } from './infrastructure/prisma-analytics.store';
import { AdminDashboardController, PublicAnalyticsController } from './presentation/analytics.controllers';

@Module({
  controllers: [PublicAnalyticsController, AdminDashboardController],
  providers: [{ provide: ANALYTICS_STORE, useClass: PrismaAnalyticsStore }, TrackAnalyticsEventUseCase, DashboardUseCase],
})
export class AnalyticsModule {}
