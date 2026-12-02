import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import {
  enumValues, LevelFilter, ProgramType, SchoolSort, SchoolTopTier, TOPIK_LEVELS, TUITION_RANGES, TuitionRange,
} from '../../../../shared/domain/constants/enums';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../../../../shared/domain/constants/limits';
import { ToArray } from '../../../../shared/presentation/dto/transforms';
import { Transform } from 'class-transformer';

const TUITION_KEYS = Object.keys(TUITION_RANGES) as TuitionRange[];

export class SearchSchoolsRequest {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) keyword?: string;

  @ApiPropertyOptional({ type: [String] }) @IsOptional() @ToArray() @IsArray() @IsUUID('all', { each: true })
  regionIds?: string[];

  @ApiPropertyOptional({ enum: ProgramType, isArray: true }) @IsOptional() @ToArray() @IsArray() @IsIn(enumValues(ProgramType), { each: true })
  programTypes?: ProgramType[];

  @ApiPropertyOptional({ enum: SchoolTopTier, isArray: true }) @IsOptional() @ToArray() @IsArray() @IsIn(enumValues(SchoolTopTier), { each: true })
  topTiers?: SchoolTopTier[];

  @ApiPropertyOptional({ enum: LevelFilter, isArray: true }) @IsOptional() @ToArray() @IsArray() @IsIn(enumValues(LevelFilter), { each: true })
  levels?: LevelFilter[];

  @ApiPropertyOptional({ type: [String] }) @IsOptional() @ToArray() @IsArray() @IsUUID('all', { each: true })
  majorIds?: string[];

  @ApiPropertyOptional({ enum: TUITION_KEYS, isArray: true }) @IsOptional() @ToArray() @IsArray() @IsIn(TUITION_KEYS, { each: true })
  tuitionRanges?: TuitionRange[];

  @ApiPropertyOptional({ type: [Number], description: 'Exact TOPIK level; 0 = no requirement' })
  @IsOptional() @ToArray() @Transform(({ value }) => (Array.isArray(value) ? value.map(Number) : value))
  @IsArray() @IsIn([...TOPIK_LEVELS], { each: true })
  topikLevels?: number[];

  @ApiPropertyOptional({ enum: SchoolSort, default: SchoolSort.RELEVANCE }) @IsOptional() @IsIn(enumValues(SchoolSort))
  sort?: SchoolSort;

  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) page: number = 1;

  @ApiPropertyOptional({ default: DEFAULT_PAGE_SIZE }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(MAX_PAGE_SIZE)
  pageSize: number = DEFAULT_PAGE_SIZE;
}
