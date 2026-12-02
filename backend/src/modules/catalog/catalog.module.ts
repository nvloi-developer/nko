import { Module } from '@nestjs/common';
import { CATALOG_REPOSITORY } from './application/catalog.repository';
import {
  DeleteCatalogItemUseCase,
  GetCatalogItemUseCase,
  ListCatalogItemsUseCase,
  SaveCatalogItemUseCase,
} from './application/use-cases/catalog.use-cases';
import { PrismaCatalogRepository } from './infrastructure/prisma-catalog.repository';
import { AdminMajorsController, AdminRegionsController } from './presentation/admin-catalog.controllers';

@Module({
  controllers: [AdminRegionsController, AdminMajorsController],
  providers: [
    { provide: CATALOG_REPOSITORY, useClass: PrismaCatalogRepository },
    ListCatalogItemsUseCase,
    GetCatalogItemUseCase,
    SaveCatalogItemUseCase,
    DeleteCatalogItemUseCase,
  ],
  exports: [ListCatalogItemsUseCase],
})
export class CatalogModule {}
