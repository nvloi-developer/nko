import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsOptional, IsString, MaxLength } from 'class-validator';
import { Actor } from '../../../shared/domain/actor';
import { PERMISSIONS } from '../../../shared/domain/constants/permissions';
import { CurrentActor, Public, RequirePermission } from '../../../shared/presentation/decorators/auth.decorators';
import { ok } from '../../../shared/presentation/response';
import { SITE_STAT_COUNT, SITE_STAT_MAX, SiteSettings } from '../domain/site-settings';
import { GetSiteSettingsUseCase, UpdateSiteSettingsUseCase } from '../application/site-settings';

export class SaveSiteSettingsRequest {
  @ApiProperty() @IsString() @MaxLength(20) hotline: string;
  @ApiProperty() @IsString() @MaxLength(120) email: string;
  @ApiProperty() @IsString() @MaxLength(40) hours: string;
  @ApiProperty() @IsString() @MaxLength(200) address: string;
  @ApiProperty() @IsString() @MaxLength(120) license: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(300) zalo?: string | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(300) messenger?: string | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(300) facebook?: string | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(300) kakao?: string | null;
  @ApiProperty({ type: [String], minItems: SITE_STAT_COUNT, maxItems: SITE_STAT_COUNT })
  @IsArray() @ArrayMinSize(SITE_STAT_COUNT) @ArrayMaxSize(SITE_STAT_COUNT) @IsString({ each: true }) @MaxLength(SITE_STAT_MAX, { each: true })
  heroStats: string[];
  @ApiProperty({ type: [String], minItems: SITE_STAT_COUNT, maxItems: SITE_STAT_COUNT })
  @IsArray() @ArrayMinSize(SITE_STAT_COUNT) @ArrayMaxSize(SITE_STAT_COUNT) @IsString({ each: true }) @MaxLength(SITE_STAT_MAX, { each: true })
  bandStats: string[];

  toInput(): SiteSettings {
    return {
      hotline: this.hotline, email: this.email, hours: this.hours, address: this.address, license: this.license,
      zalo: this.zalo ?? null, messenger: this.messenger ?? null, facebook: this.facebook ?? null, kakao: this.kakao ?? null,
      heroStats: [...this.heroStats], bandStats: [...this.bandStats],
    };
  }
}

@ApiTags('public/site-settings')
@Public()
@Controller('public/site-settings')
export class PublicSiteSettingsController {
  constructor(private readonly getUc: GetSiteSettingsUseCase) {}
  @Get()
  async get() {
    const { updatedAt: _updatedAt, ...settings } = await this.getUc.execute();
    return ok(settings);
  }
}

@ApiTags('admin/site-settings')
@Controller('admin/site-settings')
export class AdminSiteSettingsController {
  constructor(
    private readonly getUc: GetSiteSettingsUseCase,
    private readonly updateUc: UpdateSiteSettingsUseCase,
  ) {}

  @Get() @RequirePermission(PERMISSIONS.SETTING_READ)
  async get() { return ok(await this.getUc.execute()); }

  @Put() @RequirePermission(PERMISSIONS.SETTING_UPDATE)
  async update(@Body() b: SaveSiteSettingsRequest, @CurrentActor() a: Actor) {
    await this.updateUc.execute(b.toInput(), a);
    return ok(await this.getUc.execute());
  }
}
