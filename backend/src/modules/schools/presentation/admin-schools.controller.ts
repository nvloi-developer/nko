import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Actor } from '../../../shared/domain/actor';
import { PERMISSIONS } from '../../../shared/domain/constants/permissions';
import { CurrentActor, RequirePermission } from '../../../shared/presentation/decorators/auth.decorators';
import { ok, page } from '../../../shared/presentation/response';
import { GetAdminSchoolUseCase, ListAdminSchoolsUseCase, ManageSchoolUseCase } from '../application/use-cases/admin-schools.use-cases';
import { AdminSchoolListRequest, SaveSchoolRequest, SetFeaturedRequest } from './dto/admin-school.request';

@ApiTags('admin/schools')
@Controller('admin/schools')
export class AdminSchoolsController {
  constructor(
    private readonly listUc: ListAdminSchoolsUseCase,
    private readonly getUc: GetAdminSchoolUseCase,
    private readonly manage: ManageSchoolUseCase,
  ) {}

  @Get() @RequirePermission(PERMISSIONS.SCHOOL_READ)
  async list(@Query() q: AdminSchoolListRequest) {
    return page(await this.listUc.execute(q), (i) => i);
  }

  @Get(':id') @RequirePermission(PERMISSIONS.SCHOOL_READ)
  async get(@Param('id', ParseUUIDPipe) id: string) {
    return ok(await this.getUc.execute(id));
  }

  @Post() @RequirePermission(PERMISSIONS.SCHOOL_CREATE)
  async create(@Body() body: SaveSchoolRequest, @CurrentActor() actor: Actor) {
    return ok({ id: await this.manage.create(body.toInput(), actor) });
  }

  @Patch(':id') @RequirePermission(PERMISSIONS.SCHOOL_UPDATE)
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() body: SaveSchoolRequest, @CurrentActor() actor: Actor) {
    await this.manage.update(id, body.toInput(), actor);
    return ok({ id });
  }

  @Patch(':id/featured') @RequirePermission(PERMISSIONS.SCHOOL_UPDATE)
  async setFeatured(@Param('id', ParseUUIDPipe) id: string, @Body() body: SetFeaturedRequest, @CurrentActor() actor: Actor) {
    await this.manage.setFeatured(id, body.isFeatured, body.featuredOrder ?? null, actor);
    return ok({ id });
  }

  @Delete(':id') @HttpCode(204) @RequirePermission(PERMISSIONS.SCHOOL_DELETE)
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() actor: Actor) {
    await this.manage.remove(id, actor);
  }
}
