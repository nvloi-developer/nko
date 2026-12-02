import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDate, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { Response } from 'express';
import { Actor } from '../../../shared/domain/actor';
import { enumValues, Locale, LOCALES, Track } from '../../../shared/domain/constants/enums';
import { PERMISSIONS } from '../../../shared/domain/constants/permissions';
import { CurrentActor, RequirePermission } from '../../../shared/presentation/decorators/auth.decorators';
import { RequestLocale } from '../../../shared/presentation/decorators/locale.decorator';
import { PaginationRequest } from '../../../shared/presentation/dto/pagination.request';
import { ToBoolean, Trim } from '../../../shared/presentation/dto/transforms';
import { ok, page } from '../../../shared/presentation/response';
import { AdminStudentsUseCase, FavoriteSchoolsUseCase, MyProfileUseCase } from '../application/student.use-cases';
import { StudentFilter } from '../application/student.ports';

class UpdateMeRequest {
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MinLength(2) @MaxLength(120) fullName?: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @Trim() @IsString() @MaxLength(30) phone?: string | null;
  @ApiPropertyOptional({ enum: Track }) @IsOptional() @IsIn(enumValues(Track)) profileType?: Track;
  @ApiPropertyOptional({ enum: LOCALES }) @IsOptional() @IsIn(LOCALES) preferredLocale?: Locale;
}
class OnboardingRequest {
  @ApiProperty({ enum: Track }) @IsIn(enumValues(Track)) profileType: Track;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MinLength(2) @MaxLength(120) fullName?: string;
}
class MergeFavoritesRequest {
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMaxSize(500) @IsUUID('all', { each: true }) schoolIds: string[];
}
class LockRequest {
  @ApiProperty() @IsBoolean() isLocked: boolean;
}
export class StudentListRequest extends PaginationRequest {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) keyword?: string;
  @ApiPropertyOptional({ enum: Track }) @IsOptional() @IsIn(enumValues(Track)) profileType?: Track;
  @ApiPropertyOptional() @IsOptional() @ToBoolean() @IsBoolean() isLocked?: boolean;
  @ApiPropertyOptional() @IsOptional() @Type(() => Date) @IsDate() from?: Date;
  @ApiPropertyOptional() @IsOptional() @Type(() => Date) @IsDate() to?: Date;
  toFilter(): StudentFilter {
    return { page: this.page, pageSize: this.pageSize, keyword: this.keyword, profileType: this.profileType, isLocked: this.isLocked, from: this.from, to: this.to };
  }
}

/** Logged-in website user (any role can use the student pages). */
@ApiTags('public/me')
@ApiBearerAuth()
@Controller('public/me')
export class MeController {
  constructor(private readonly me: MyProfileUseCase, private readonly favorites: FavoriteSchoolsUseCase) {}

  @Get() async get(@CurrentActor() a: Actor) { return ok(await this.me.get(a)); }
  @Patch() async update(@CurrentActor() a: Actor, @Body() b: UpdateMeRequest) { return ok(await this.me.update(a, b)); }
  @Post('onboarding') async onboarding(@CurrentActor() a: Actor, @Body() b: OnboardingRequest) {
    return ok(await this.me.completeOnboarding(a, b.profileType, b.fullName));
  }

  @Get('favorite-schools') async listFavorites(@CurrentActor() a: Actor, @RequestLocale() locale: Locale) {
    return ok(await this.favorites.list(a, locale));
  }
  @Get('favorite-schools/ids') async favoriteIds(@CurrentActor() a: Actor) { return ok(await this.favorites.ids(a)); }
  @Post('favorite-schools/merge') async merge(@CurrentActor() a: Actor, @Body() b: MergeFavoritesRequest) {
    return ok(await this.favorites.merge(a, b.schoolIds));
  }
  @Put('favorite-schools/:schoolId') @HttpCode(204)
  async add(@CurrentActor() a: Actor, @Param('schoolId', ParseUUIDPipe) id: string) { await this.favorites.add(a, id); }
  @Delete('favorite-schools/:schoolId') @HttpCode(204)
  async remove(@CurrentActor() a: Actor, @Param('schoolId', ParseUUIDPipe) id: string) { await this.favorites.remove(a, id); }
}

@ApiTags('admin/students')
@Controller('admin/students')
export class AdminStudentsController {
  constructor(private readonly uc: AdminStudentsUseCase) {}

  @Get() @RequirePermission(PERMISSIONS.STUDENT_READ)
  async list(@Query() q: StudentListRequest) { return page(await this.uc.list(q.toFilter()), (s) => s); }

  @Get('export') @RequirePermission(PERMISSIONS.STUDENT_EXPORT)
  async export(@Query() q: StudentListRequest, @CurrentActor() a: Actor, @Res() res: Response) {
    const { page: _p, pageSize: _s, ...filter } = q.toFilter();
    const stream = await this.uc.export(filter, a);
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="nko-students-${stamp}.xlsx"`);
    stream.pipe(res);
  }

  @Get(':id') @RequirePermission(PERMISSIONS.STUDENT_READ)
  async get(@Param('id', ParseUUIDPipe) id: string) { return ok(await this.uc.get(id)); }

  @Patch(':id/lock') @RequirePermission(PERMISSIONS.STUDENT_UPDATE)
  async lock(@Param('id', ParseUUIDPipe) id: string, @Body() b: LockRequest, @CurrentActor() a: Actor) {
    await this.uc.setLocked(id, b.isLocked, a);
    return ok({ id });
  }
}
