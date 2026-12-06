import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateNested,
} from 'class-validator';
import {
  DocumentRequirement, DossierFlag, DossierPhase, DossierStatusKind, enumValues, IntakeMonth, StudyLevel, Track,
} from '../../../shared/domain/constants/enums';
import { DOCUMENT_FORM_ALLOWED_TYPES, DOSSIER_FILE_ALLOWED_TYPES, DOSSIER_FILE_MAX_BYTES } from '../../../shared/domain/constants/limits';
import { PaginationRequest } from '../../../shared/presentation/dto/pagination.request';
import { Trim } from '../../../shared/presentation/dto/transforms';
import { DOSSIER_TABS, DossierTab } from '../application/dossier.ports';
import { SALES_RANGES, SalesRange } from '../application/sales-dashboard.use-case';

export class DossierListRequest extends PaginationRequest {
  @ApiPropertyOptional({ enum: DOSSIER_TABS }) @IsOptional() @IsIn(DOSSIER_TABS) tab?: DossierTab;
  @ApiPropertyOptional({ enum: DossierPhase }) @IsOptional() @IsIn(enumValues(DossierPhase)) phase?: DossierPhase;
  @ApiPropertyOptional({ enum: Track }) @IsOptional() @IsIn(enumValues(Track)) track?: Track;
  @ApiPropertyOptional() @IsOptional() @IsUUID() statusId?: string;
  @ApiPropertyOptional({ description: 'uuid or "none"' }) @IsOptional() @Matches(/^(none|[0-9a-f-]{36})$/i) assigneeId?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(2000) @Max(2100) intakeYear?: number;
  @ApiPropertyOptional({ enum: IntakeMonth }) @IsOptional() @IsIn(enumValues(IntakeMonth)) intakeMonth?: IntakeMonth;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) keyword?: string;
  toFilter() {
    return {
      page: this.page, pageSize: this.pageSize, tab: this.tab, phase: this.phase, track: this.track, statusId: this.statusId,
      assigneeId: this.assigneeId, intakeYear: this.intakeYear, intakeMonth: this.intakeMonth, keyword: this.keyword,
    };
  }
}

class IntakeFields {
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsUUID() schoolId?: string | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(200) major?: string | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsInt() @Min(2000) @Max(2100) intakeYear?: number | null;
  @ApiPropertyOptional({ enum: IntakeMonth, nullable: true }) @IsOptional() @IsIn(enumValues(IntakeMonth)) intakeMonth?: IntakeMonth | null;
}

export class CreateDossierRequest extends IntakeFields {
  @ApiProperty() @IsUUID() leadId: string;
  @ApiProperty({ enum: Track }) @IsIn(enumValues(Track)) track: Track;
  @ApiProperty({ enum: StudyLevel }) @IsIn(enumValues(StudyLevel)) studyLevel: StudyLevel;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @Trim() @IsEmail() @MaxLength(200) email?: string | null;
}

export class ConversionPreviewRequest {
  @ApiProperty() @IsUUID() leadId: string;
  @ApiProperty({ enum: Track }) @IsIn(enumValues(Track)) track: Track;
  @ApiProperty({ enum: StudyLevel }) @IsIn(enumValues(StudyLevel)) studyLevel: StudyLevel;
}

export class ChangeStatusRequest {
  @ApiProperty() @IsUUID() toStatusId: string;
  @ApiProperty() @IsInt() version: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) reason?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() called?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) callNote?: string;
}

export class UndoRequest {
  @ApiProperty() @IsString() @Matches(/^\d+$/) eventId: string;
}

export class FlagRequest {
  @ApiProperty({ enum: DossierFlag }) @IsIn(enumValues(DossierFlag)) flag: DossierFlag;
  @ApiProperty() @IsBoolean() on: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class WithdrawRequest {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) reason: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) note?: string;
}

export class RelinkRequest extends IntakeFields {
  @ApiProperty() @IsBoolean() keepPaid: boolean;
}

export class ReassignRequest {
  @ApiProperty() @IsUUID() assigneeId: string;
}

export class NoteRequest {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(5000) note: string;
}

export class UpdateDossierRequest extends IntakeFields {
  @ApiProperty() @IsInt() version: number;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MinLength(2) @MaxLength(120) fullName?: string;
  @ApiPropertyOptional() @IsOptional() @Trim() @IsString() @MinLength(6) @MaxLength(30) phone?: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @Trim() @IsEmail() @MaxLength(200) email?: string | null;
}

export class LinkStudentRequest {
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsUUID() studentId: string | null;
}

export class AddDocumentRequest {
  @ApiProperty() @IsUUID() documentTypeId: string;
  @ApiProperty({ enum: DocumentRequirement }) @IsIn(enumValues(DocumentRequirement)) requirement: DocumentRequirement;
}

export class ReviewDocumentRequest {
  @ApiProperty() @IsBoolean() approve: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) feedback?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() raiseFlag?: boolean;
}

export class FileUploadRequest {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) fileName: string;
  @ApiProperty({ enum: DOSSIER_FILE_ALLOWED_TYPES }) @IsIn([...DOSSIER_FILE_ALLOWED_TYPES]) contentType: string;
  @ApiProperty() @IsInt() @Min(1) @Max(DOSSIER_FILE_MAX_BYTES) size: number;
}

export class FileConfirmRequest extends FileUploadRequest {
  @ApiProperty() @IsString() @MaxLength(300) path: string;
}

export class StatusCreateRequest {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(120) name: string;
  @ApiProperty({ enum: DossierPhase }) @IsIn(enumValues(DossierPhase)) phase: DossierPhase;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() forVn?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() forKr?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() requiresCall?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() emailEnabled?: boolean;
  @ApiPropertyOptional({ enum: DossierStatusKind }) @IsOptional() @IsIn(enumValues(DossierStatusKind)) kind?: DossierStatusKind;
}

export class StatusUpdateRequest {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) @MaxLength(120) name?: string;
  @ApiPropertyOptional({ enum: DossierPhase }) @IsOptional() @IsIn(enumValues(DossierPhase)) phase?: DossierPhase;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() forVn?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() forKr?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() requiresCall?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() emailEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) @MaxLength(200) emailSubject?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(10000) emailBody?: string;
  @ApiPropertyOptional({ enum: DossierStatusKind }) @IsOptional() @IsIn(enumValues(DossierStatusKind)) kind?: DossierStatusKind;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isHidden?: boolean;
  @ApiPropertyOptional({ nullable: true, description: 'Cẩm nang guide post' }) @IsOptional() @IsUUID() guidePostId?: string | null;
}

export class ReorderRequest {
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMaxSize(200) @IsUUID('all', { each: true }) ids: string[];
}

export class TemplateUpdateRequest {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() enabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) @MaxLength(200) subject?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(10000) body?: string;
}

export class DocumentTypeRequest {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) name: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(1000) guide?: string | null;
}

export class DocumentTypeUpdateRequest {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) @MaxLength(200) name?: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(1000) guide?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}

export class FormUploadRequest {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) fileName: string;
  @ApiProperty({ enum: DOCUMENT_FORM_ALLOWED_TYPES }) @IsIn([...DOCUMENT_FORM_ALLOWED_TYPES]) contentType: string;
  @ApiProperty() @IsInt() @Min(1) @Max(DOSSIER_FILE_MAX_BYTES) size: number;
}

export class FormSetRequest {
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(300) path: string | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(200) fileName: string | null;
}

export class RuleItem {
  @ApiProperty({ enum: Track }) @IsIn(enumValues(Track)) track: Track;
  @ApiProperty({ enum: StudyLevel }) @IsIn(enumValues(StudyLevel)) studyLevel: StudyLevel;
  @ApiProperty() @IsUUID() documentTypeId: string;
  @ApiProperty({ enum: DocumentRequirement }) @IsIn(enumValues(DocumentRequirement)) requirement: DocumentRequirement;
}

export class MatrixRequest {
  @ApiProperty({ type: [RuleItem] }) @IsArray() @ArrayMaxSize(2000) @ValidateNested({ each: true }) @Type(() => RuleItem) rules: RuleItem[];
}

export class HandoverRequest {
  @ApiProperty() @IsUUID() fromId: string;
  @ApiProperty() @IsUUID() toId: string;
}

export class SalesDashboardRequest {
  @ApiPropertyOptional({ enum: SALES_RANGES }) @IsOptional() @IsIn(SALES_RANGES) range?: SalesRange;
}
