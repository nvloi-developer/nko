import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { RATE_LIMITS } from './shared/domain/constants/limits';
import { isLoopbackAddress } from './shared/presentation/loopback';
import { CoreModule } from './shared/infrastructure/core.module';
import { AuthGuard } from './shared/presentation/guards/auth.guard';
import { DomainErrorFilter } from './shared/presentation/filters/domain-error.filter';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { SchoolsModule } from './modules/schools/schools.module';
import { ServicePackagesModule } from './modules/service-packages/service-packages.module';
import { LeadsModule } from './modules/leads/leads.module';
import { DossiersModule } from './modules/dossiers/dossiers.module';
import { PostsModule } from './modules/posts/posts.module';
import { StudentsModule } from './modules/students/students.module';
import { AdminsModule } from './modules/admins/admins.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { SiteSettingsModule } from './modules/site-settings/site-settings.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    CoreModule,
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: RATE_LIMITS.DEFAULT.ttlMs, limit: RATE_LIMITS.DEFAULT.limit }],
      // Reads from our own Next.js server (server-side rendering) come from loopback with no visitor address and
      // must not use up one shared quota. Writes (lead form, feedback, analytics) are always limited.
      skipIf: (ctx) => {
        const req = ctx.switchToHttp().getRequest<{ method: string; ip?: string }>();
        return req.method === 'GET' && isLoopbackAddress(req.ip);
      },
    }),
    PermissionsModule,
    CatalogModule,
    SchoolsModule,
    ServicePackagesModule,
    LeadsModule,
    DossiersModule,
    PostsModule,
    StudentsModule,
    AdminsModule,
    AuditLogsModule,
    AnalyticsModule,
    UploadsModule,
    SiteSettingsModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_FILTER, useClass: DomainErrorFilter },
  ],
})
export class AppModule {}
