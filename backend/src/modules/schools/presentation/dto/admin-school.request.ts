import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUrl, IsUUID, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';
import {
  ContentStatus, enumValues, InstructionLanguage, IntakeMonth, Locale, LOCALES, SchoolOwnership, SchoolTopTier, StudyLevel, TuitionPeriod,
} from '../../../../shared/domain/constants/enums';
import { PaginationRequest } from '../../../../shared/presentation/dto/pagination.request';
import { ToBoolean } from '../../../../shared/presentation/dto/transforms';
import { SchoolProps } from '../../domain/school';

const URL_OPTS = { require_protocol: true };

export class SchoolTranslationRequest {
  @ApiProperty({ enum: LOCALES }) @IsIn(LOCALES) locale: Locale;
  @ApiProperty() @IsString() @MaxLength(200) name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) shortDescription?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20000) overview?: string | null;
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMaxSize(12) @IsString({ each: true }) @MaxLength(300, { each: true }) highlights: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20000) admissionRequirements?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20000) dormitoryInfo?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) seoTitle?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(400) seoDescription?: string | null;
}

export class ProgramTranslationRequest {
  @ApiProperty({ enum: LOCALES }) @IsIn(LOCALES) locale: Locale;
  @ApiProperty() @IsString() @MaxLength(200) name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(5000) description?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) notes?: string | null;
}

export class SchoolProgramRequest {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty({ enum: StudyLevel }) @IsIn(enumValues(StudyLevel)) level: StudyLevel;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsUUID() majorId?: string | null;
  @ApiProperty() @IsInt() @Min(0) @Max(1_000_000_000) tuitionAmount: number;
  @ApiProperty({ enum: TuitionPeriod }) @IsIn(enumValues(TuitionPeriod)) tuitionPeriod: TuitionPeriod;
  @ApiProperty() @IsInt() @Min(0) @Max(6) topikMin: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(120) durationMonths?: number | null;
  @ApiProperty({ enum: IntakeMonth, isArray: true }) @IsArray() @IsIn(enumValues(IntakeMonth), { each: true }) intakes: IntakeMonth[];
  @ApiProperty({ enum: InstructionLanguage }) @IsIn(enumValues(InstructionLanguage)) instructionLanguage: InstructionLanguage;
  @ApiProperty() @IsBoolean() isActive: boolean;
  @ApiProperty() @IsInt() @Min(0) sortOrder: number;
  @ApiProperty({ type: [ProgramTranslationRequest] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ProgramTranslationRequest)
  translations: ProgramTranslationRequest[];
}

export class ScholarshipTranslationRequest {
  @ApiProperty({ enum: LOCALES }) @IsIn(LOCALES) locale: Locale;
  @ApiProperty() @IsString() @MaxLength(200) name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) criteria?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) benefit?: string | null;
}

export class SchoolScholarshipRequest {
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(100) discountPercent?: number | null;
  @ApiProperty() @IsInt() @Min(0) sortOrder: number;
  @ApiProperty({ type: [ScholarshipTranslationRequest] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ScholarshipTranslationRequest)
  translations: ScholarshipTranslationRequest[];
}

export class SchoolMediaRequest {
  @ApiProperty() @IsUrl(URL_OPTS) @MaxLength(1000) url: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) altText?: string | null;
  @ApiProperty() @IsInt() @Min(0) sortOrder: number;
}

export class SaveSchoolRequest {
  @ApiProperty() @IsString() @MaxLength(120) slug: string;
  @ApiProperty() @IsString() @MaxLength(200) koreanName: string;
  @ApiProperty() @IsUUID() regionId: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) city?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) address?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsUrl(URL_OPTS) googleMapsUrl?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsUrl(URL_OPTS) websiteUrl?: string | null;
  @ApiPropertyOptional({ enum: SchoolOwnership, nullable: true }) @IsOptional() @IsIn(enumValues(SchoolOwnership)) ownership?: SchoolOwnership | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() foundedYear?: number | null;
  @ApiPropertyOptional({ enum: SchoolTopTier, nullable: true }) @IsOptional() @IsIn(enumValues(SchoolTopTier)) topTier?: SchoolTopTier | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) totalStudents?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) internationalStudents?: number | null;
  @ApiProperty() @IsBoolean() hasDormitory: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) dormitoryFeeMin?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) dormitoryFeeMax?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) applicationFee?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsUrl(URL_OPTS) logoUrl?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsUrl(URL_OPTS) coverUrl?: string | null;
  @ApiProperty() @IsBoolean() isFeatured: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(99) featuredOrder?: number | null;
  @ApiProperty({ enum: ContentStatus }) @IsIn(enumValues(ContentStatus)) status: ContentStatus;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) sortOrder?: number;
  @ApiProperty({ type: [SchoolTranslationRequest] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => SchoolTranslationRequest)
  translations: SchoolTranslationRequest[];
  @ApiProperty({ type: [SchoolProgramRequest] }) @IsArray() @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => SchoolProgramRequest)
  programs: SchoolProgramRequest[];
  @ApiProperty({ type: [SchoolScholarshipRequest] }) @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => SchoolScholarshipRequest)
  scholarships: SchoolScholarshipRequest[];
  @ApiProperty({ type: [SchoolMediaRequest] }) @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => SchoolMediaRequest)
  media: SchoolMediaRequest[];

  toInput(): SchoolProps {
    return {
      ...this,
      slug: this.slug.trim().toLowerCase(),
      sortOrder: this.sortOrder ?? 0,
      translations: this.translations.map((t) => ({ ...t })),
      programs: this.programs.map((p) => ({ ...p, majorId: p.level === 'LANGUAGE' ? null : p.majorId ?? null })),
      scholarships: this.scholarships.map((s) => ({ ...s })),
      media: this.media.map((m) => ({ ...m })),
    };
  }
}

export class SetFeaturedRequest {
  @ApiProperty() @IsBoolean() isFeatured: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(99) featuredOrder?: number | null;
}

export class AdminSchoolListRequest extends PaginationRequest {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) keyword?: string;
  @ApiPropertyOptional({ enum: ContentStatus }) @IsOptional() @IsIn(enumValues(ContentStatus)) status?: ContentStatus;
  @ApiPropertyOptional() @IsOptional() @IsUUID() regionId?: string;
  @ApiPropertyOptional({ enum: [...enumValues(SchoolTopTier), 'NONE'] }) @IsOptional() @IsIn([...enumValues(SchoolTopTier), 'NONE']) topTier?: SchoolTopTier | 'NONE';
  @ApiPropertyOptional() @IsOptional() @ToBoolean() @IsBoolean() isFeatured?: boolean;
}
