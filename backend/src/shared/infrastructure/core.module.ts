import { Global, Module } from '@nestjs/common';
import { ClsModule } from 'nestjs-cls';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { AUDIT_LOGGER } from '../application/ports/audit-logger.port';
import { CLOCK, systemClock } from '../application/ports/clock.port';
import { CONTENT_REVALIDATOR } from '../application/ports/content-revalidator.port';
import { SPREADSHEET_EXPORTER } from '../application/ports/spreadsheet-exporter.port';
import { AUTH_ADMIN_GATEWAY } from '../application/ports/auth-admin.port';
import { EMAIL_SENDER } from '../application/ports/email-sender.port';
import { PRIVATE_FILE_STORAGE } from '../application/ports/private-file-storage.port';
import { TOKEN_VERIFIER } from '../application/ports/identity.port';
import { APP_ENV, loadEnv } from './config/env';
import { PrismaService } from './prisma/prisma.service';
import { CoreDbModule } from './core-db.module';
import { PrismaAuditLogger } from './audit/prisma-audit-logger';
import { HttpContentRevalidator } from './revalidate/http-content-revalidator';
import { ExcelJsSpreadsheetExporter } from './excel/exceljs-spreadsheet-exporter';
import { SupabaseAuthAdminGateway } from './supabase/supabase-auth-admin.gateway';
import { SupabaseJwksTokenVerifier } from './auth/supabase-jwks-token-verifier';
import { SmtpEmailSender } from './email/smtp-email-sender';
import { SupabasePrivateFileStorage } from './storage/supabase-private-file-storage';

/** Wires shared ports → implementations once for the whole app (Dependency Inversion). */
@Global()
@Module({
  imports: [
    CoreDbModule,
    ClsModule.forRoot({
      global: true,
      middleware: { mount: true },
      plugins: [
        new ClsPluginTransactional({
          imports: [CoreDbModule],
          adapter: new TransactionalAdapterPrisma({ prismaInjectionToken: PrismaService }),
        }),
      ],
    }),
  ],
  providers: [
    { provide: APP_ENV, useFactory: () => loadEnv() },
    { provide: CLOCK, useValue: systemClock },
    { provide: AUDIT_LOGGER, useClass: PrismaAuditLogger },
    { provide: CONTENT_REVALIDATOR, useClass: HttpContentRevalidator },
    { provide: SPREADSHEET_EXPORTER, useClass: ExcelJsSpreadsheetExporter },
    { provide: AUTH_ADMIN_GATEWAY, useClass: SupabaseAuthAdminGateway },
    { provide: TOKEN_VERIFIER, useClass: SupabaseJwksTokenVerifier },
    { provide: EMAIL_SENDER, useClass: SmtpEmailSender },
    { provide: PRIVATE_FILE_STORAGE, useClass: SupabasePrivateFileStorage },
  ],
  exports: [APP_ENV, CLOCK, AUDIT_LOGGER, CONTENT_REVALIDATOR, SPREADSHEET_EXPORTER, AUTH_ADMIN_GATEWAY, TOKEN_VERIFIER, EMAIL_SENDER, PRIVATE_FILE_STORAGE],
})
export class CoreModule {}
