import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Actor } from '../../../shared/domain/actor';
import { PERMISSIONS } from '../../../shared/domain/constants/permissions';
import { CurrentActor, RequirePermission } from '../../../shared/presentation/decorators/auth.decorators';
import { ok } from '../../../shared/presentation/response';
import { CatalogKind } from '../domain/catalog-item';
import {
  DeleteCatalogItemUseCase,
  GetCatalogItemUseCase,
  ListCatalogItemsUseCase,
  SaveCatalogItemUseCase,
} from '../application/use-cases/catalog.use-cases';
import { CatalogItemRequest } from './dto/catalog-item.request';
import { presentCatalogItem } from './catalog.presenter';

/** Shared handler logic; the two controllers only differ by kind + permission codes. */
abstract class CatalogControllerBase {
  protected abstract readonly kind: CatalogKind;
  constructor(
    protected readonly listUc: ListCatalogItemsUseCase,
    protected readonly getUc: GetCatalogItemUseCase,
    protected readonly saveUc: SaveCatalogItemUseCase,
    protected readonly deleteUc: DeleteCatalogItemUseCase,
  ) {}
  protected async doList() {
    return ok((await this.listUc.execute(this.kind)).map(presentCatalogItem));
  }
  protected async doGet(id: string) {
    return ok(presentCatalogItem(await this.getUc.execute(this.kind, id)));
  }
  protected async doCreate(body: CatalogItemRequest, actor: Actor) {
    return ok({ id: await this.saveUc.create(this.kind, body.toInput(), actor) });
  }
  protected async doUpdate(id: string, body: CatalogItemRequest, actor: Actor) {
    await this.saveUc.update(this.kind, id, body.toInput(), actor);
    return ok({ id });
  }
  protected async doDelete(id: string, actor: Actor) {
    await this.deleteUc.execute(this.kind, id, actor);
  }
}

@ApiTags('admin/regions')
@Controller('admin/regions')
export class AdminRegionsController extends CatalogControllerBase {
  protected readonly kind = 'region' as const;
  // Own constructor so Nest emits DI metadata (an undecorated abstract base has none → deps were undefined).
  constructor(listUc: ListCatalogItemsUseCase, getUc: GetCatalogItemUseCase, saveUc: SaveCatalogItemUseCase, deleteUc: DeleteCatalogItemUseCase) {
    super(listUc, getUc, saveUc, deleteUc);
  }
  @Get() @RequirePermission(PERMISSIONS.REGION_READ) list() { return this.doList(); }
  @Get(':id') @RequirePermission(PERMISSIONS.REGION_READ) get(@Param('id', ParseUUIDPipe) id: string) { return this.doGet(id); }
  @Post() @RequirePermission(PERMISSIONS.REGION_CREATE)
  create(@Body() b: CatalogItemRequest, @CurrentActor() a: Actor) { return this.doCreate(b, a); }
  @Patch(':id') @RequirePermission(PERMISSIONS.REGION_UPDATE)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() b: CatalogItemRequest, @CurrentActor() a: Actor) { return this.doUpdate(id, b, a); }
  @Delete(':id') @HttpCode(204) @RequirePermission(PERMISSIONS.REGION_DELETE)
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) { return this.doDelete(id, a); }
}

@ApiTags('admin/majors')
@Controller('admin/majors')
export class AdminMajorsController extends CatalogControllerBase {
  protected readonly kind = 'major' as const;
  // Own constructor so Nest emits DI metadata (an undecorated abstract base has none → deps were undefined).
  constructor(listUc: ListCatalogItemsUseCase, getUc: GetCatalogItemUseCase, saveUc: SaveCatalogItemUseCase, deleteUc: DeleteCatalogItemUseCase) {
    super(listUc, getUc, saveUc, deleteUc);
  }
  @Get() @RequirePermission(PERMISSIONS.MAJOR_READ) list() { return this.doList(); }
  @Get(':id') @RequirePermission(PERMISSIONS.MAJOR_READ) get(@Param('id', ParseUUIDPipe) id: string) { return this.doGet(id); }
  @Post() @RequirePermission(PERMISSIONS.MAJOR_CREATE)
  create(@Body() b: CatalogItemRequest, @CurrentActor() a: Actor) { return this.doCreate(b, a); }
  @Patch(':id') @RequirePermission(PERMISSIONS.MAJOR_UPDATE)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() b: CatalogItemRequest, @CurrentActor() a: Actor) { return this.doUpdate(id, b, a); }
  @Delete(':id') @HttpCode(204) @RequirePermission(PERMISSIONS.MAJOR_DELETE)
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) { return this.doDelete(id, a); }
}
