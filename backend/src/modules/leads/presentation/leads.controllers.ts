import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsDate, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength,
} from 'class-validator';
import { Response } from 'express';
import { Actor } from '../../../shared/domain/actor';
import { enumValues, LeadSource, LeadStatus, Locale, StudyLevel, Track, VisaType } from '../../../shared/domain/constants/enums';
import { MAX_COMPARE_SCHOOLS, RATE_LIMITS } from '../../../shared/domain/constants/limits';
import { PERMISSIONS } from '../../../shared/domain/constants/permissions';
import { CurrentActor, OptionalActor, OptionalAuth, RequirePermission } from '../../../shared/presentation/decorators/auth.decorators';
import { RequestLocale } from '../../../shared/presentation/decorators/locale.decorator';
import { PaginationRequest } from '../../../shared/presentation/dto/pagination.request';
import { Trim } from '../../../shared/presentation/dto/transforms';
import { ok, page } from '../../../shared/presentation/response';
import { allowedNextStatuses } from '../domain/lead';
import { AdminLeadsUseCase, SubmitLeadUseCase } from '../application/lead.use-cases';
import { LeadFilter } from '../application/lead.ports';

export class SubmitLeadRequest {
  @ApiProperty() @Trim() @IsString() @MinLength(2) @MaxLength(120) fullName: string;
  @ApiProperty() @Trim() @IsString() @MinLength(6) @MaxLength(30) phone: string;
  @ApiProperty({ enum: Track }) @IsIn(enumValues(Track)) track: Track;
  @ApiProperty({ enum: StudyLevel }) @IsIn(enumValues(StudyLevel)) studyLevel: StudyLevel;
  @ApiPropertyOptional({ enum: VisaType }) @IsOptional() @IsIn(enumValues(VisaType)) visaType?: VisaType;
  @ApiProperty({ enum: LeadSource }) @IsIn(enumValues(LeadSource)) source: LeadSource;
  @ApiPropertyOptional() @IsOptional() @IsUUID() servicePackageId?: string;
  @ApiPropertyOptional({ type: [String], maxItems: MAX_COMPARE_SCHOOLS }) @IsOptional() @IsArray() @ArrayMaxSize(MAX_COMPARE_SCHOOLS) @IsUUID('all', { each: true })
  schoolIds?: string[];
  @ApiProperty({ description: 'Privacy-policy consent (Decree 13/2023) — required every time' }) @IsBoolean() consent: boolean;
}

export class LeadListRequest extends PaginationRequest {
  @ApiPropertyOptional({ enum: LeadStatus }) @IsOptional() @IsIn(enumValues(LeadStatus)) status?: LeadStatus;
  @ApiPropertyOptional({ enum: Track }) @IsOptional() @IsIn(enumValues(Track)) track?: Track;
  @ApiPropertyOptional({ enum: LeadSource }) @IsOptional() @IsIn(enumValues(LeadSource)) source?: LeadSource;
  @ApiPropertyOptional({ description: 'ISO date (inclusive)' }) @IsOptional() @Type(() => Date) @IsDate() from?: Date;
  @ApiPropertyOptional({ description: 'ISO date (exclusive)' }) @IsOptional() @Type(() => Date) @IsDate() to?: Date;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) keyword?: string;
  toFilter(): LeadFilter {
    return { page: this.page, pageSize: this.pageSize, status: this.status, track: this.track, source: this.source, from: this.from, to: this.to, keyword: this.keyword };
  }
}

class ChangeLeadStatusRequest {
  @ApiProperty({ enum: LeadStatus }) @IsIn(enumValues(LeadStatus)) status: LeadStatus;
}
class LeadNoteRequest {
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(5000) note: string | null;
}

@ApiTags('public/leads')
@Controller('public/leads')
export class PublicLeadsController {
  constructor(private readonly submit: SubmitLeadUseCase) {}

  /** Response never reveals data of an earlier lead — only whether it was merged. */
  @Post()
  @OptionalAuth()
  @Throttle({ default: { ttl: RATE_LIMITS.LEAD_SUBMIT.ttlMs, limit: RATE_LIMITS.LEAD_SUBMIT.limit } })
  async create(@Body() body: SubmitLeadRequest, @RequestLocale() locale: Locale, @OptionalActor() actor: Actor | null) {
    const r = await this.submit.execute({ ...body, locale }, actor);
    return ok({ ok: true, merged: r.merged });
  }
}

@ApiTags('admin/leads')
@Controller('admin/leads')
export class AdminLeadsController {
  constructor(private readonly uc: AdminLeadsUseCase) {}

  @Get() @RequirePermission(PERMISSIONS.LEAD_READ)
  async list(@Query() q: LeadListRequest) {
    return page(await this.uc.list(q.toFilter()), (l) => l);
  }

  @Get('export') @RequirePermission(PERMISSIONS.LEAD_EXPORT)
  async export(@Query() q: LeadListRequest, @CurrentActor() actor: Actor, @Res() res: Response) {
    const { page: _p, pageSize: _s, ...filter } = q.toFilter();
    const stream = await this.uc.export(filter, actor);
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="nko-leads-${stamp}.xlsx"`);
    stream.pipe(res);
  }

  @Get(':id') @RequirePermission(PERMISSIONS.LEAD_READ)
  async get(@Param('id', ParseUUIDPipe) id: string) {
    const lead = await this.uc.get(id);
    return ok({ ...lead, allowedNextStatuses: allowedNextStatuses(lead.status) });
  }

  @Patch(':id/status') @RequirePermission(PERMISSIONS.LEAD_UPDATE)
  async changeStatus(@Param('id', ParseUUIDPipe) id: string, @Body() b: ChangeLeadStatusRequest, @CurrentActor() actor: Actor) {
    await this.uc.changeStatus(id, b.status, actor);
    return ok({ id });
  }

  @Patch(':id/note') @RequirePermission(PERMISSIONS.LEAD_UPDATE)
  async note(@Param('id', ParseUUIDPipe) id: string, @Body() b: LeadNoteRequest, @CurrentActor() actor: Actor) {
    await this.uc.updateNote(id, b.note ?? null, actor);
    return ok({ id });
  }
}
