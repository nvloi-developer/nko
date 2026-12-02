import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { SCHOOL_READER, SCHOOL_WRITER } from './application/school.ports';
import {
  CompareSchoolsUseCase, GetFeaturedSchoolsUseCase, GetSchoolCardsUseCase, GetSchoolDetailUseCase, SearchSchoolsUseCase,
} from './application/use-cases/public-schools.use-cases';
import { GetAdminSchoolUseCase, ListAdminSchoolsUseCase, ManageSchoolUseCase } from './application/use-cases/admin-schools.use-cases';
import { PrismaSchoolReader } from './infrastructure/prisma-school.reader';
import { PrismaSchoolWriter } from './infrastructure/prisma-school.writer';
import { PublicSchoolsController } from './presentation/public-schools.controller';
import { AdminSchoolsController } from './presentation/admin-schools.controller';

@Module({
  imports: [CatalogModule],
  controllers: [PublicSchoolsController, AdminSchoolsController],
  providers: [
    { provide: SCHOOL_READER, useClass: PrismaSchoolReader },
    { provide: SCHOOL_WRITER, useClass: PrismaSchoolWriter },
    SearchSchoolsUseCase, GetFeaturedSchoolsUseCase, GetSchoolDetailUseCase, CompareSchoolsUseCase, GetSchoolCardsUseCase,
    ListAdminSchoolsUseCase, GetAdminSchoolUseCase, ManageSchoolUseCase,
  ],
  exports: [GetSchoolCardsUseCase],
})
export class SchoolsModule {}
