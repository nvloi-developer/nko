import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MaxLength } from 'class-validator';
import { Locale, LOCALES } from '../../domain/constants/enums';

export class NameTranslationRequest {
  @ApiProperty({ enum: LOCALES }) @IsIn(LOCALES) locale: Locale;
  @ApiProperty() @IsString() @MaxLength(200) name: string;
}
