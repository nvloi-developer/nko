import { Module } from '@nestjs/common';
import { AdminServicePackagesUseCase, ListServicePackagesUseCase, SERVICE_PACKAGE_REPOSITORY } from './application/service-packages';
import { PrismaServicePackageRepository } from './infrastructure/prisma-service-package.repository';
import { AdminServicePackagesController, PublicServicePackagesController } from './presentation/service-packages.controllers';

@Module({
  controllers: [PublicServicePackagesController, AdminServicePackagesController],
  providers: [
    { provide: SERVICE_PACKAGE_REPOSITORY, useClass: PrismaServicePackageRepository },
    ListServicePackagesUseCase,
    AdminServicePackagesUseCase,
  ],
})
export class ServicePackagesModule {}
