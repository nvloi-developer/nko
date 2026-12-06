import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsDate, IsEmail, IsIn, IsISO8601, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength,
} from 'class-validator';
import { Response } from 'express';
import { Actor } from '../../../shared/domain/actor';
import {
  enumValues, LeadActivityType, LeadSource, LeadStatus, Locale, MANUAL_LEAD_ACTIVITY_TYPES, MANUAL_LEAD_SOURCES, StudyLevel, Track, VisaType,
} from '../../../shared/domain/constants/enums';
import { MAX_COMPARE_SCHOOLS, RATE_LIMITS } from '../../../shared/domain/constants/limits';
import { PERMISSIONS } from '../../../shared/domain/constants/permissions';
import { CurrentActor, OptionalActor, OptionalAuth, RequirePermission, SuperAdminOnly } from '../../../shared/presentation/decorators/auth.decorators';
import { RequestLocale } from '../../../shared/presentation/decorators/locale.decorator';
import { PaginationRequest } from '../../../shared/presentation/dto/pagination.request';
import { Trim } from '../../../shared/presentation/dto/transforms';
import { ok, page } from '../../../shared/presentation/response';
import { MANUAL_LEAD_STATUSES } from '../domain/lead';
import { AdminLeadsUseCase, SubmitLeadUseCase } from '../application/lead.use-cases';
import { LEAD_TABS, LeadSourceFilter, LeadTab } from '../application/lead.ports';

export class SubmitLeadRequest {
  @ApiProperty() @Trim() @IsString() @MinLength(2) @MaxLength(120) fullName: string;
  @ApiProperty() @Trim() @IsString() @MinLength(6) @MaxLength(30) phone: string;
  @ApiProperty({ enum: Track }) @IsIn(enumValues(Track)) track: Track;
  @ApiProperty({ enum: StudyLevel }) @IsIn(enumValues(StudyLevel)) studyLevel: StudyLevel;
  @ApiPropertyOptional({ enum: VisaType }) @IsOptional() @IsIn(enumValues(VisaType)) visaType?: VisaType;
  @ApiProperty({ enum: LeadSource }) @IsIn(enumValues(LeadSource)) source: LeadSource;
  @ApiPropertyOptional() @IsOptional() @IsUUID() servicePackageId?: string;
  @ApiPropertyOptional({ description: 'Cẩm nang post the form was sent from' }) @IsOptional() @IsUUID() postId?: string;
  @ApiPropertyOptional({ type: [String], maxItems: MAX_COMPARE_SCHOOLS }) @IsOptional() @IsArray() @ArrayMaxSize(MAX_COMPARE_SCHOOLS) @IsUUID('all', { each: true })
  schoolIds?: string[];
  @ApiProperty({ description: 'Privacy-policy consent (Decree 13/2023) — required every time' }) @IsBoolean() consent: boolean;
}

export class LeadListRequest extends PaginationRequest {
  @ApiPropertyOptional({ enum: LEAD_TABS }) @IsOptional() @IsIn(LEAD_TABS) tab?: LeadTab;
  @ApiPropertyOptional({ enum: LeadStatus }) @IsOptional() @IsIn(enumValues(LeadStatus)) status?: LeadStatus;
  @ApiPropertyOptional({ enum: Track }) @IsOptional() @IsIn(enumValues(Track)) track?: Track;
  @ApiPropertyOptional({ description: 'A LeadSource, or WEBSITE for all web form sources' })
  @IsOptional() @IsIn([...enumValues(LeadSource), 'WEBSITE']) source?: LeadSourceFilter;
  @ApiPropertyOptional({ description: 'uuid, or "none" for unassigned (super_admin only)' })
  @IsOptional() @Matches(/^(none|[0-9a-f-]{36})$/i) assigneeId?: string;
  @ApiPropertyOptional({ description: 'ISO date (inclusive)' }) @IsOptional() @Type(() => Date) @IsDate() from?: Date;
  @ApiPropertyOptional({ description: 'ISO date (exclusive)' }) @IsOptional() @Type(() => Date) @IsDate() to?: Date;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) keyword?: string;
  toFilter() {
    return {
      page: this.page, pageSize: this.pageSize, tab: this.tab, status: this.status, track: this.track, source: this.source,
      assigneeId: this.assigneeId, from: this.from, to: this.to, keyword: this.keyword,
    };
  }
}

export class CreateLeadRequest {
  @ApiProperty() @Trim() @IsString() @MinLength(2) @MaxLength(120) fullName: string;
  @ApiProperty() @Trim() @IsString() @MinLength(6) @MaxLength(30) phone: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsEmail() @MaxLength(200) email?: string;
  @ApiProperty({ enum: Track }) @IsIn(enumValues(Track)) track: Track;
  @ApiProperty({ enum: StudyLevel }) @IsIn(enumValues(StudyLevel)) studyLevel: StudyLevel;
  @ApiProperty({ enum: MANUAL_LEAD_SOURCES }) @IsIn(MANUAL_LEAD_SOURCES) source: LeadSource;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) note?: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsUUID() assigneeId?: string | null;
}

class ChangeLeadStatusRequest {
  @ApiProperty({ enum: MANUAL_LEAD_STATUSES }) @IsIn(MANUAL_LEAD_STATUSES) status: LeadStatus;
  @ApiPropertyOptional({ description: 'YYYY-MM-DD — required for CONSIDERING / NURTURE' })
  @IsOptional() @IsISO8601({ strict: true }) nextContactAt?: string;
  @ApiPropertyOptional({ description: 'Required for LOST' }) @IsOptional() @IsString() @MaxLength(200) lostReason?: string;
}
class LeadNoteRequest {
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(5000) note: string | null;
}
class AssignLeadRequest {
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsUUID() assigneeId: string | null;
}
class NextContactRequest {
  @ApiPropertyOptional({ nullable: true, description: 'YYYY-MM-DD' }) @IsOptional() @IsISO8601({ strict: true }) nextContactAt: string | null;
}
class LeadActivityRequest {
  @ApiProperty({ enum: MANUAL_LEAD_ACTIVITY_TYPES }) @IsIn(MANUAL_LEAD_ACTIVITY_TYPES) type: LeadActivityType;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(2000) note: string;
}

/** "YYYY-MM-DD" → UTC midnight (the shape of a @db.Date column). */
const toDateOnly = (v?: string | null): Date | null | undefined => (v === undefined ? undefined : v === null ? null : new Date(`${v.slice(0, 10)}T00:00:00.000Z`));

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
  async list(@Query() q: LeadListRequest, @CurrentActor() actor: Actor) {
    return page(await this.uc.list(q.toFilter(), actor), (l) => l);
  }

  @Get('summary') @RequirePermission(PERMISSIONS.LEAD_READ)
  async summary(@Query() q: LeadListRequest, @CurrentActor() actor: Actor) {
    const { page: _p, pageSize: _s, status: _st, ...filter } = q.toFilter();
    return ok(await this.uc.summary(filter, actor));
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

  @Post() @RequirePermission(PERMISSIONS.LEAD_CREATE)
  async create(@Body() b: CreateLeadRequest, @CurrentActor() actor: Actor) {
    return ok({ id: await this.uc.create(b, actor) });
  }

  @Get(':id') @RequirePermission(PERMISSIONS.LEAD_READ)
  async get(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() actor: Actor) {
    return ok(await this.uc.get(id, actor));
  }

  @Patch(':id/status') @RequirePermission(PERMISSIONS.LEAD_UPDATE)
  async changeStatus(@Param('id', ParseUUIDPipe) id: string, @Body() b: ChangeLeadStatusRequest, @CurrentActor() actor: Actor) {
    await this.uc.changeStatus(id, { to: b.status, nextContactAt: toDateOnly(b.nextContactAt), lostReason: b.lostReason }, actor);
    return ok({ id });
  }

  @Patch(':id/assignee') @SuperAdminOnly()
  async assign(@Param('id', ParseUUIDPipe) id: string, @Body() b: AssignLeadRequest, @CurrentActor() actor: Actor) {
    await this.uc.assign(id, b.assigneeId ?? null, actor);
    return ok({ id });
  }

  @Patch(':id/next-contact') @RequirePermission(PERMISSIONS.LEAD_UPDATE)
  async nextContact(@Param('id', ParseUUIDPipe) id: string, @Body() b: NextContactRequest, @CurrentActor() actor: Actor) {
    await this.uc.setNextContact(id, toDateOnly(b.nextContactAt ?? null) ?? null, actor);
    return ok({ id });
  }

  @Post(':id/activities') @RequirePermission(PERMISSIONS.LEAD_UPDATE)
  async activity(@Param('id', ParseUUIDPipe) id: string, @Body() b: LeadActivityRequest, @CurrentActor() actor: Actor) {
    await this.uc.addActivity(id, b.type, b.note, actor);
    return ok({ id });
  }

  @Patch(':id/note') @RequirePermission(PERMISSIONS.LEAD_UPDATE)
  async note(@Param('id', ParseUUIDPipe) id: string, @Body() b: LeadNoteRequest, @CurrentActor() actor: Actor) {
    await this.uc.updateNote(id, b.note ?? null, actor);
    return ok({ id });
  }
}
