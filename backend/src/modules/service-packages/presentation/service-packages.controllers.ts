import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { Actor } from '../../../shared/domain/actor';
import { enumValues, Locale, LOCALES, Track } from '../../../shared/domain/constants/enums';
import { PERMISSIONS } from '../../../shared/domain/constants/permissions';
import { ValidationError } from '../../../shared/domain/domain-error';
import { CurrentActor, Public, RequirePermission } from '../../../shared/presentation/decorators/auth.decorators';
import { RequestLocale } from '../../../shared/presentation/decorators/locale.decorator';
import { ok } from '../../../shared/presentation/response';
import { ServicePackageProps } from '../domain/service-package';
import { AdminServicePackagesUseCase, ListServicePackagesUseCase } from '../application/service-packages';

class PackageTranslationRequest {
  @ApiProperty({ enum: LOCALES }) @IsIn(LOCALES) locale: Locale;
  @ApiProperty() @IsString() @MaxLength(120) name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) subtitle?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) badge?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) footnote?: string | null;
}
class ItemTranslationRequest {
  @ApiProperty({ enum: LOCALES }) @IsIn(LOCALES) locale: Locale;
  @ApiProperty() @IsString() @MaxLength(300) content: string;
}
class PackageItemRequest {
  @ApiProperty({ type: [ItemTranslationRequest] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ItemTranslationRequest)
  translations: ItemTranslationRequest[];
}
export class SaveServicePackageRequest {
  @ApiProperty() @IsString() @MaxLength(40) code: string;
  @ApiProperty({ enum: Track }) @IsIn(enumValues(Track)) track: Track;
  @ApiProperty() @IsBoolean() isHighlighted: boolean;
  @ApiProperty() @IsBoolean() isPublished: boolean;
  @ApiProperty() @IsInt() @Min(0) sortOrder: number;
  @ApiProperty({ type: [PackageTranslationRequest] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => PackageTranslationRequest)
  translations: PackageTranslationRequest[];
  @ApiProperty({ type: [PackageItemRequest] }) @IsArray() @ValidateNested({ each: true }) @Type(() => PackageItemRequest)
  items: PackageItemRequest[];
  toInput(): ServicePackageProps {
    return { ...this, code: this.code.trim().toUpperCase(), translations: [...this.translations], items: this.items.map((i) => ({ translations: [...i.translations] })) };
  }
}

const parseTrack = (track?: string): Track | undefined => {
  if (!track) return undefined;
  if (!(enumValues(Track) as string[]).includes(track)) throw new ValidationError('Invalid track');
  return track as Track;
};

@ApiTags('public/service-packages')
@Public()
@Controller('public/service-packages')
export class PublicServicePackagesController {
  constructor(private readonly listUc: ListServicePackagesUseCase) {}
  @Get() @ApiQuery({ name: 'track', enum: Track, required: false })
  async list(@RequestLocale() locale: Locale, @Query('track') track?: string) {
    return ok(await this.listUc.execute(parseTrack(track), locale));
  }
}

@ApiTags('admin/service-packages')
@Controller('admin/service-packages')
export class AdminServicePackagesController {
  constructor(private readonly uc: AdminServicePackagesUseCase) {}

  @Get() @RequirePermission(PERMISSIONS.SERVICE_PACKAGE_READ) @ApiQuery({ name: 'track', enum: Track, required: false })
  async list(@Query('track') track?: string) { return ok(await this.uc.list(parseTrack(track))); }

  @Get(':id') @RequirePermission(PERMISSIONS.SERVICE_PACKAGE_READ)
  async get(@Param('id', ParseUUIDPipe) id: string) { return ok(await this.uc.get(id)); }

  @Post() @RequirePermission(PERMISSIONS.SERVICE_PACKAGE_CREATE)
  async create(@Body() b: SaveServicePackageRequest, @CurrentActor() a: Actor) { return ok({ id: await this.uc.create(b.toInput(), a) }); }

  @Patch(':id') @RequirePermission(PERMISSIONS.SERVICE_PACKAGE_UPDATE)
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() b: SaveServicePackageRequest, @CurrentActor() a: Actor) {
    await this.uc.update(id, b.toInput(), a);
    return ok({ id });
  }

  @Delete(':id') @HttpCode(204) @RequirePermission(PERMISSIONS.SERVICE_PACKAGE_DELETE)
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) { await this.uc.remove(id, a); }
}
