import { Body, Controller, Get, HttpCode, Post, Query, Req } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsIn, IsObject, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { Request } from 'express';
import { AnalyticsEventType, enumValues, Locale, LOCALES } from '../../../shared/domain/constants/enums';
import { DASHBOARD_RANGES, DashboardRange, RATE_LIMITS } from '../../../shared/domain/constants/limits';
import { PERMISSIONS } from '../../../shared/domain/constants/permissions';
import { ValidationError } from '../../../shared/domain/domain-error';
import { Public, RequirePermission } from '../../../shared/presentation/decorators/auth.decorators';
import { ok } from '../../../shared/presentation/response';
import { DashboardUseCase, TrackAnalyticsEventUseCase } from '../application/analytics.use-cases';

class TrackEventRequest {
  @ApiProperty({ enum: AnalyticsEventType }) @IsIn(enumValues(AnalyticsEventType)) type: AnalyticsEventType;
  @ApiProperty() @IsString() @MaxLength(500) path: string;
  @ApiProperty({ enum: LOCALES }) @IsIn(LOCALES) locale: Locale;
  @ApiPropertyOptional() @IsOptional() @IsUUID() schoolId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() postId?: string;
  @ApiPropertyOptional() @IsOptional() @IsObject() metadata?: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) referrer?: string;
  @ApiPropertyOptional({ description: 'Fallback when the cookie is not forwarded' }) @IsOptional() @IsUUID() visitorId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() sessionId?: string;
}

export const VISITOR_COOKIE = 'nko_vid';
export const SESSION_COOKIE = 'nko_sid';

@ApiTags('public/analytics')
@Controller('public/analytics')
export class PublicAnalyticsController {
  constructor(private readonly track: TrackAnalyticsEventUseCase) {}

  @Post('events') @Public() @HttpCode(202)
  @Throttle({ default: { ttl: RATE_LIMITS.ANALYTICS.ttlMs, limit: RATE_LIMITS.ANALYTICS.limit } })
  event(@Body() b: TrackEventRequest, @Req() req: Request) {
    const cookies = (req as Request & { cookies?: Record<string, string> }).cookies ?? {};
    this.track.execute({
      ...b,
      visitorId: cookies[VISITOR_COOKIE] ?? b.visitorId,
      sessionId: cookies[SESSION_COOKIE] ?? b.sessionId,
      userAgent: req.headers['user-agent'],
    });
    return { data: { accepted: true } };
  }
}

@ApiTags('admin/dashboard')
@Controller('admin/dashboard')
export class AdminDashboardController {
  constructor(private readonly dashboard: DashboardUseCase) {}

  @Get('summary') @RequirePermission(PERMISSIONS.DASHBOARD_READ)
  @ApiQuery({ name: 'range', enum: Object.keys(DASHBOARD_RANGES), required: false })
  async summary(@Query('range') range: string = 'today') {
    if (!(range in DASHBOARD_RANGES)) throw new ValidationError('Invalid range');
    return ok(await this.dashboard.summary(range as DashboardRange));
  }

  @Get('trend') @RequirePermission(PERMISSIONS.DASHBOARD_READ)
  async trend() { return ok(await this.dashboard.trend()); }

  @Get('top-searched-schools') @RequirePermission(PERMISSIONS.DASHBOARD_READ)
  async top() { return ok(await this.dashboard.topSearchedSchools()); }
}
