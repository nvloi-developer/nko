import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsObject, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min,
  ValidateNested,
} from 'class-validator';
import { Locale, LOCALES, POST_STAGES } from '../../../shared/domain/constants/enums';
import { PaginationRequest } from '../../../shared/presentation/dto/pagination.request';
import { POST_LIMITS } from '../domain/post';
import { POST_TABS, PostTab } from '../application/post.ports';
import { SaveIntent } from '../application/admin-posts.use-cases';
import { POST_PUBLIC_LIMITS } from '../application/public-posts.use-cases';

const SAVE_INTENTS: SaveIntent[] = ['draft', 'submit', 'publish', 'schedule'];

/* ---------- website ---------- */

export class PublicPostListRequest {
  @ApiPropertyOptional({ enum: POST_STAGES }) @IsOptional() @Type(() => Number) @IsIn(POST_STAGES) stage?: number;
  @ApiPropertyOptional({ description: 'Category code' }) @IsOptional() @Matches(/^[a-z][a-z0-9_]{1,30}$/) category?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) q?: string;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(500) page: number = 1;
  @ApiPropertyOptional({ default: POST_PUBLIC_LIMITS.pageSize }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(POST_PUBLIC_LIMITS.maxPageSize)
  pageSize: number = POST_PUBLIC_LIMITS.pageSize;
}

export class PostDetailRequest {
  @ApiPropertyOptional({ enum: POST_STAGES, description: 'Station the reader came from' })
  @IsOptional() @Type(() => Number) @IsIn(POST_STAGES) from?: number;
}

export class PostFeedbackRequest {
  @ApiProperty() @IsBoolean() helpful: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(POST_PUBLIC_LIMITS.feedbackReason) reason?: string;
}

/* ---------- CMS ---------- */

export class AdminPostListRequest extends PaginationRequest {
  @ApiPropertyOptional({ enum: POST_TABS, default: 'IN_REVIEW' }) @IsOptional() @IsIn(POST_TABS) tab: PostTab = 'IN_REVIEW';
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) q?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;
  toFilter() {
    return { tab: this.tab, q: this.q?.trim() || undefined, categoryId: this.categoryId, page: this.page, pageSize: this.pageSize };
  }
}

class PostTranslationRequest {
  @ApiProperty({ enum: LOCALES }) @IsIn(LOCALES) locale: Locale;
  @ApiProperty() @IsString() @MaxLength(POST_LIMITS.title) title: string;
  @ApiProperty() @IsString() @MaxLength(POST_LIMITS.summary) summary: string;
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMaxSize(POST_LIMITS.quickAnswers) @IsString({ each: true }) @MaxLength(POST_LIMITS.quickAnswer, { each: true })
  quickAnswers: string[];
  @ApiProperty({ description: 'Tiptap JSON document (validated against a whitelist)' }) @IsObject() body: Record<string, unknown>;
}

export class SavePostRequest {
  @ApiProperty({ enum: SAVE_INTENTS }) @IsIn(SAVE_INTENTS) intent: SaveIntent;
  @ApiPropertyOptional() @IsOptional() @IsDateString() scheduledAt?: string;
  @ApiPropertyOptional({ description: 'Empty = generated from the Vietnamese title' }) @IsOptional() @IsString() @MaxLength(POST_LIMITS.slug) slug?: string;
  @ApiProperty() @IsUUID() categoryId: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(1000) coverUrl?: string | null;
  @ApiProperty({ type: [Number], description: 'First = primary stage; empty = Kinh nghiệm chung' })
  @IsArray() @ArrayMaxSize(POST_STAGES.length) @IsIn(POST_STAGES, { each: true }) stages: number[];
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMaxSize(POST_LIMITS.relatedSchools) @IsUUID('all', { each: true }) schoolIds: string[];
  @ApiProperty({ type: [PostTranslationRequest] }) @IsArray() @ArrayMaxSize(LOCALES.length) @ValidateNested({ each: true }) @Type(() => PostTranslationRequest)
  translations: PostTranslationRequest[];

  toCommand() {
    return {
      intent: this.intent,
      scheduledAt: this.scheduledAt ? new Date(this.scheduledAt) : undefined,
      content: {
        slug: this.slug ?? '', categoryId: this.categoryId, coverUrl: this.coverUrl ?? null, stages: this.stages, schoolIds: this.schoolIds,
        translations: this.translations.map((t) => ({ locale: t.locale, title: t.title, summary: t.summary, quickAnswers: t.quickAnswers, body: t.body })),
      },
    };
  }
}

export class SchedulePostRequest {
  @ApiProperty() @IsDateString() at: string;
}

export class ReturnPostRequest {
  @ApiProperty() @IsString() @MaxLength(1000) note: string;
}

export class PinPostRequest {
  @ApiProperty() @IsBoolean() pinned: boolean;
}

export class PostOptionsRequest {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) q?: string;
}

class CategoryNameRequest {
  @ApiProperty({ enum: LOCALES }) @IsIn(LOCALES) locale: Locale;
  @ApiProperty() @IsString() @MaxLength(60) name: string;
}

export class PostCategoryRequest {
  @ApiProperty() @IsString() @MaxLength(31) code: string;
  @ApiProperty() @IsInt() @Min(0) @Max(999) sortOrder: number;
  @ApiProperty({ type: [CategoryNameRequest] }) @IsArray() @ArrayMaxSize(LOCALES.length) @ValidateNested({ each: true }) @Type(() => CategoryNameRequest)
  translations: CategoryNameRequest[];
}

export class AuthorProfileRequest {
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(40) nickname: string | null = null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(80) authorTitle: string | null = null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsInt() @Min(0) @Max(60) yearsExperience: number | null = null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(1000) avatarUrl: string | null = null;
}
