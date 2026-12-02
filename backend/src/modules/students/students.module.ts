import { Module } from '@nestjs/common';
import { SchoolsModule } from '../schools/schools.module';
import { FAVORITE_REPOSITORY, PROFILE_REPOSITORY } from './application/student.ports';
import { AdminStudentsUseCase, FavoriteSchoolsUseCase, MyProfileUseCase } from './application/student.use-cases';
import { PrismaFavoriteRepository, PrismaProfileRepository } from './infrastructure/prisma-student.repositories';
import { AdminStudentsController, MeController } from './presentation/students.controllers';

@Module({
  imports: [SchoolsModule],
  controllers: [MeController, AdminStudentsController],
  providers: [
    { provide: PROFILE_REPOSITORY, useClass: PrismaProfileRepository },
    { provide: FAVORITE_REPOSITORY, useClass: PrismaFavoriteRepository },
    MyProfileUseCase, FavoriteSchoolsUseCase, AdminStudentsUseCase,
  ],
  exports: [PROFILE_REPOSITORY],
})
export class StudentsModule {}
