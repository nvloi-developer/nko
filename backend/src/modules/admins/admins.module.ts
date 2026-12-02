import { Module } from '@nestjs/common';
import { ADMIN_REPOSITORY } from './application/admin.ports';
import { GetAdminSessionUseCase, ManageAdminsUseCase } from './application/admin.use-cases';
import { PrismaAdminRepository } from './infrastructure/prisma-admin.repository';
import { AdminAdminsController, AdminAuthController } from './presentation/admins.controllers';

@Module({
  controllers: [AdminAuthController, AdminAdminsController],
  providers: [{ provide: ADMIN_REPOSITORY, useClass: PrismaAdminRepository }, GetAdminSessionUseCase, ManageAdminsUseCase],
})
export class AdminsModule {}
