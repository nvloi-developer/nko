import { Module } from '@nestjs/common';
import { DossierMailer } from './application/dossier-mailer';
import { DOSSIER_REPOSITORY } from './application/dossier.ports';
import { AdminDossiersUseCase } from './application/dossier.use-cases';
import { LibraryUseCase } from './application/library.use-cases';
import { SalesDashboardUseCase } from './application/sales-dashboard.use-case';
import { StatusConfigUseCase } from './application/status-config.use-cases';
import { StudentDossiersUseCase } from './application/student-dossiers.use-cases';
import { TeamUseCase } from './application/team.use-cases';
import { LIBRARY_STORE, SALES_DASHBOARD_QUERY, STATUS_CONFIG_STORE, STUDENT_DOSSIER_STORE, TEAM_STORE } from './application/config.ports';
import { OutboxWorker } from './infrastructure/outbox-worker';
import { PrismaLibraryStore, PrismaStatusConfigStore, PrismaStudentDossierStore, PrismaTeamStore } from './infrastructure/prisma-config.stores';
import { PrismaSalesDashboardQuery } from './infrastructure/prisma-sales-dashboard.query';
import { PrismaDossierRepository } from './infrastructure/prisma-dossier.repository';
import {
  AdminDossiersController, DocumentLibraryController, DossierStatusesController, MyDossiersController, SalesController,
} from './presentation/dossier.controllers';

@Module({
  controllers: [AdminDossiersController, DossierStatusesController, DocumentLibraryController, SalesController, MyDossiersController],
  providers: [
    { provide: DOSSIER_REPOSITORY, useClass: PrismaDossierRepository },
    { provide: STATUS_CONFIG_STORE, useClass: PrismaStatusConfigStore },
    { provide: LIBRARY_STORE, useClass: PrismaLibraryStore },
    { provide: SALES_DASHBOARD_QUERY, useClass: PrismaSalesDashboardQuery },
    { provide: TEAM_STORE, useClass: PrismaTeamStore },
    { provide: STUDENT_DOSSIER_STORE, useClass: PrismaStudentDossierStore },
    DossierMailer, AdminDossiersUseCase, StatusConfigUseCase, LibraryUseCase, SalesDashboardUseCase, TeamUseCase, StudentDossiersUseCase, OutboxWorker,
  ],
})
export class DossiersModule {}
