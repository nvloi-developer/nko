import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { NameTranslationRequest } from '../../../../shared/presentation/dto/translation.request';
import { CatalogItemProps } from '../../domain/catalog-item';

export class CatalogItemRequest {
  @ApiProperty({ description: 'Region code (UPPER_SNAKE) or major slug (kebab-case)' })
  @IsString() @MaxLength(80) key: string;

  @ApiPropertyOptional({ default: 0 }) @IsOptional() @IsInt() @Min(0) sortOrder?: number;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() isActive?: boolean;

  @ApiProperty({ type: [NameTranslationRequest] })
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => NameTranslationRequest)
  translations: NameTranslationRequest[];

  toInput(): CatalogItemProps {
    return { key: this.key.trim(), sortOrder: this.sortOrder ?? 0, isActive: this.isActive ?? true, translations: this.translations };
  }
}
