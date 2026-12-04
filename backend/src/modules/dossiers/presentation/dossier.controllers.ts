import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Actor } from '../../../shared/domain/actor';
import { PERMISSIONS } from '../../../shared/domain/constants/permissions';
import { AdminAuthenticated, CurrentActor, RequirePermission, SuperAdminOnly } from '../../../shared/presentation/decorators/auth.decorators';
import { ok, page } from '../../../shared/presentation/response';
import { AdminDossiersUseCase } from '../application/dossier.use-cases';
import { LibraryUseCase } from '../application/library.use-cases';
import { SalesDashboardUseCase } from '../application/sales-dashboard.use-case';
import { StatusConfigUseCase } from '../application/status-config.use-cases';
import { StudentDossiersUseCase } from '../application/student-dossiers.use-cases';
import { TeamUseCase } from '../application/team.use-cases';
import {
  AddDocumentRequest, ChangeStatusRequest, ConversionPreviewRequest, CreateDossierRequest, DocumentTypeRequest, DocumentTypeUpdateRequest,
  DossierListRequest, FileConfirmRequest, FileUploadRequest, FlagRequest, FormSetRequest, FormUploadRequest, HandoverRequest, LinkStudentRequest,
  MatrixRequest, NoteRequest, ReassignRequest, RelinkRequest, ReorderRequest, ReviewDocumentRequest, SalesDashboardRequest, StatusCreateRequest,
  StatusUpdateRequest, TemplateUpdateRequest, UndoRequest, UpdateDossierRequest, WithdrawRequest,
} from './dossier.requests';

const xlsx = (res: Response, name: string) => {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${name}-${stamp}.xlsx"`);
};

@ApiTags('admin/dossiers')
@Controller('admin/dossiers')
export class AdminDossiersController {
  constructor(private readonly uc: AdminDossiersUseCase) {}

  @Get() @RequirePermission(PERMISSIONS.DOSSIER_READ)
  async list(@Query() q: DossierListRequest, @CurrentActor() a: Actor) {
    return page(await this.uc.list(q.toFilter(), a), (d) => d);
  }

  @Get('summary') @RequirePermission(PERMISSIONS.DOSSIER_READ)
  async summary(@Query() q: DossierListRequest, @CurrentActor() a: Actor) {
    const { page: _p, pageSize: _s, phase: _ph, ...f } = q.toFilter();
    return ok(await this.uc.summary(f, a));
  }

  @Get('export') @RequirePermission(PERMISSIONS.DOSSIER_EXPORT)
  async export(@Query() q: DossierListRequest, @CurrentActor() a: Actor, @Res() res: Response) {
    const { page: _p, pageSize: _s, ...f } = q.toFilter();
    const stream = await this.uc.export(f, a);
    xlsx(res, 'nko-ho-so');
    stream.pipe(res);
  }

  @Get('conversion-preview') @RequirePermission(PERMISSIONS.DOSSIER_CREATE)
  async preview(@Query() q: ConversionPreviewRequest, @CurrentActor() a: Actor) {
    return ok(await this.uc.conversionPreview(q.leadId, q.track, q.studyLevel, a));
  }

  @Post() @RequirePermission(PERMISSIONS.DOSSIER_CREATE)
  async create(@Body() b: CreateDossierRequest, @CurrentActor() a: Actor) {
    return ok(await this.uc.createFromLead(b, a));
  }

  @Get(':id') @RequirePermission(PERMISSIONS.DOSSIER_READ)
  async get(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) {
    return ok(await this.uc.get(id, a));
  }

  @Patch(':id') @RequirePermission(PERMISSIONS.DOSSIER_UPDATE)
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() b: UpdateDossierRequest, @CurrentActor() a: Actor) {
    await this.uc.updateInfo(id, b, a);
    return ok({ id });
  }

  @Post(':id/status') @RequirePermission(PERMISSIONS.DOSSIER_UPDATE)
  async status(@Param('id', ParseUUIDPipe) id: string, @Body() b: ChangeStatusRequest, @CurrentActor() a: Actor) {
    return ok(await this.uc.changeStatus(id, b, a));
  }

  @Post(':id/undo') @RequirePermission(PERMISSIONS.DOSSIER_UPDATE)
  async undo(@Param('id', ParseUUIDPipe) id: string, @Body() b: UndoRequest, @CurrentActor() a: Actor) {
    await this.uc.undo(id, b.eventId, a);
    return ok({ id });
  }

  @Post(':id/flags') @RequirePermission(PERMISSIONS.DOSSIER_UPDATE)
  async flag(@Param('id', ParseUUIDPipe) id: string, @Body() b: FlagRequest, @CurrentActor() a: Actor) {
    await this.uc.setFlag(id, b.flag, b.on, b.note ?? null, a);
    return ok({ id });
  }

  @Post(':id/withdraw') @RequirePermission(PERMISSIONS.DOSSIER_UPDATE)
  async withdraw(@Param('id', ParseUUIDPipe) id: string, @Body() b: WithdrawRequest, @CurrentActor() a: Actor) {
    await this.uc.withdraw(id, b.reason, b.note ?? null, a);
    return ok({ id });
  }

  @Post(':id/relink') @RequirePermission(PERMISSIONS.DOSSIER_CREATE)
  async relink(@Param('id', ParseUUIDPipe) id: string, @Body() b: RelinkRequest, @CurrentActor() a: Actor) {
    return ok(await this.uc.relink(id, b, a));
  }

  @Patch(':id/assignee') @SuperAdminOnly()
  async reassign(@Param('id', ParseUUIDPipe) id: string, @Body() b: ReassignRequest, @CurrentActor() a: Actor) {
    await this.uc.reassign(id, b.assigneeId, a);
    return ok({ id });
  }

  @Patch(':id/student') @RequirePermission(PERMISSIONS.DOSSIER_UPDATE)
  async link(@Param('id', ParseUUIDPipe) id: string, @Body() b: LinkStudentRequest, @CurrentActor() a: Actor) {
    await this.uc.linkStudent(id, b.studentId ?? null, a);
    return ok({ id });
  }

  @Post(':id/notes') @RequirePermission(PERMISSIONS.DOSSIER_UPDATE)
  async note(@Param('id', ParseUUIDPipe) id: string, @Body() b: NoteRequest, @CurrentActor() a: Actor) {
    await this.uc.addNote(id, b.note, a);
    return ok({ id });
  }

  @Post(':id/documents') @RequirePermission(PERMISSIONS.DOSSIER_UPDATE)
  async addDocument(@Param('id', ParseUUIDPipe) id: string, @Body() b: AddDocumentRequest, @CurrentActor() a: Actor) {
    return ok({ id: await this.uc.addDocument(id, b.documentTypeId, b.requirement, a) });
  }

  @Post(':id/documents/:docId/review') @RequirePermission(PERMISSIONS.DOSSIER_UPDATE)
  async review(@Param('id', ParseUUIDPipe) id: string, @Param('docId', ParseUUIDPipe) docId: string, @Body() b: ReviewDocumentRequest, @CurrentActor() a: Actor) {
    await this.uc.reviewDocument(id, docId, b, a);
    return ok({ id: docId });
  }

  @Post(':id/documents/:docId/upload-url') @RequirePermission(PERMISSIONS.DOSSIER_UPDATE)
  async uploadUrl(@Param('id', ParseUUIDPipe) id: string, @Param('docId', ParseUUIDPipe) docId: string, @Body() b: FileUploadRequest, @CurrentActor() a: Actor) {
    return ok(await this.uc.requestUpload(id, docId, b, a));
  }

  @Post(':id/documents/:docId/files') @RequirePermission(PERMISSIONS.DOSSIER_UPDATE)
  async confirm(@Param('id', ParseUUIDPipe) id: string, @Param('docId', ParseUUIDPipe) docId: string, @Body() b: FileConfirmRequest, @CurrentActor() a: Actor) {
    return ok({ id: await this.uc.confirmUpload(id, docId, b, a) });
  }

  @Get(':id/files/:fileId/url') @RequirePermission(PERMISSIONS.DOSSIER_READ)
  async fileUrl(@Param('id', ParseUUIDPipe) id: string, @Param('fileId', ParseUUIDPipe) fileId: string, @CurrentActor() a: Actor) {
    return ok(await this.uc.viewFile(id, fileId, a));
  }
}

/** Status list + email templates. Reading is open to any admin (the dossier screens need it); writing is super only. */
@ApiTags('admin/dossier-statuses')
@Controller('admin/dossier-statuses')
export class DossierStatusesController {
  constructor(private readonly uc: StatusConfigUseCase) {}

  @Get() @AdminAuthenticated()
  async list() { return ok(await this.uc.list()); }

  @Post() @SuperAdminOnly()
  async create(@Body() b: StatusCreateRequest, @CurrentActor() a: Actor) { return ok({ id: await this.uc.create(b, a) }); }

  @Put('order') @SuperAdminOnly()
  async reorder(@Body() b: ReorderRequest, @CurrentActor() a: Actor) { await this.uc.reorder(b.ids, a); return ok({ ok: true }); }

  @Get('templates') @SuperAdminOnly()
  async templates() { return ok(await this.uc.templates()); }

  @Patch('templates/:key') @SuperAdminOnly()
  async template(@Param('key') key: string, @Body() b: TemplateUpdateRequest, @CurrentActor() a: Actor) {
    await this.uc.updateTemplate(key, b, a);
    return ok({ key });
  }

  @Patch(':id') @SuperAdminOnly()
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() b: StatusUpdateRequest, @CurrentActor() a: Actor) {
    await this.uc.update(id, b, a);
    return ok({ id });
  }

  @Delete(':id') @SuperAdminOnly() @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) { await this.uc.remove(id, a); }
}

@ApiTags('admin/document-library')
@Controller('admin/document-library')
export class DocumentLibraryController {
  constructor(private readonly uc: LibraryUseCase) {}

  /** Active types: any admin (the "add a document" dialog). `all=1` incl. hidden: super only. */
  @Get('types') @AdminAuthenticated()
  async types(@Query('all') all: string | undefined, @CurrentActor() a: Actor) { return ok(await this.uc.listTypes(all === '1' && a.isSuperAdmin)); }

  @Post('types') @SuperAdminOnly()
  async create(@Body() b: DocumentTypeRequest, @CurrentActor() a: Actor) { return ok({ id: await this.uc.createType(b, a) }); }

  @Patch('types/:id') @SuperAdminOnly()
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() b: DocumentTypeUpdateRequest, @CurrentActor() a: Actor) {
    await this.uc.updateType(id, b, a);
    return ok({ id });
  }

  @Post('types/:id/form-upload-url') @SuperAdminOnly()
  async formUpload(@Param('id', ParseUUIDPipe) id: string, @Body() b: FormUploadRequest, @CurrentActor() a: Actor) {
    return ok(await this.uc.requestFormUpload(id, b.fileName, a));
  }

  @Put('types/:id/form') @SuperAdminOnly()
  async setForm(@Param('id', ParseUUIDPipe) id: string, @Body() b: FormSetRequest, @CurrentActor() a: Actor) {
    await this.uc.setForm(id, b.path && b.fileName ? { path: b.path, fileName: b.fileName } : null, a);
    return ok({ id });
  }

  @Get('types/:id/form-url') @AdminAuthenticated()
  async formUrl(@Param('id', ParseUUIDPipe) id: string) { return ok(await this.uc.formUrl(id)); }

  @Get('matrix') @SuperAdminOnly()
  async matrix() { return ok(await this.uc.matrix()); }

  @Put('matrix') @SuperAdminOnly()
  async saveMatrix(@Body() b: MatrixRequest, @CurrentActor() a: Actor) { await this.uc.saveMatrix(b.rules, a); return ok({ ok: true }); }
}

@ApiTags('admin/sales')
@Controller('admin/sales')
export class SalesController {
  constructor(private readonly dashboard: SalesDashboardUseCase, private readonly team: TeamUseCase) {}

  @Get('dashboard') @SuperAdminOnly()
  async get(@Query() q: SalesDashboardRequest, @CurrentActor() a: Actor) { return ok(await this.dashboard.get(q.range ?? '30d', a)); }

  /** Dropdowns for the lead & dossier screens (staff list only for super_admin). */
  @Get('options') @AdminAuthenticated()
  async options(@CurrentActor() a: Actor) { return ok(await this.team.options(a)); }

  @Get('workload/:id') @SuperAdminOnly()
  async workload(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) { return ok(await this.team.workload(id, a)); }

  @Post('handover') @SuperAdminOnly()
  async handover(@Body() b: HandoverRequest, @CurrentActor() a: Actor) { return ok(await this.team.handover(b.fromId, b.toId, a)); }
}

/** Website account: my dossiers. */
@ApiTags('public/me')
@ApiBearerAuth()
@Controller('public/me/dossiers')
export class MyDossiersController {
  constructor(private readonly uc: StudentDossiersUseCase) {}

  @Get() async list(@CurrentActor() a: Actor) { return ok(await this.uc.list(a)); }
  @Get(':id') async get(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) { return ok(await this.uc.get(id, a)); }

  @Post(':id/consent') @HttpCode(204)
  async consent(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) { await this.uc.consent(id, a); }

  @Post(':id/documents/:docId/upload-url')
  async uploadUrl(@Param('id', ParseUUIDPipe) id: string, @Param('docId', ParseUUIDPipe) docId: string, @Body() b: FileUploadRequest, @CurrentActor() a: Actor) {
    return ok(await this.uc.requestUpload(id, docId, b, a));
  }

  @Post(':id/documents/:docId/files')
  async confirm(@Param('id', ParseUUIDPipe) id: string, @Param('docId', ParseUUIDPipe) docId: string, @Body() b: FileConfirmRequest, @CurrentActor() a: Actor) {
    return ok({ id: await this.uc.confirmUpload(id, docId, b, a) });
  }

  @Get(':id/documents/:docId/form-url')
  async formUrl(@Param('id', ParseUUIDPipe) id: string, @Param('docId', ParseUUIDPipe) docId: string, @CurrentActor() a: Actor) {
    return ok(await this.uc.formUrl(id, docId, a));
  }

  @Get(':id/files/:fileId/url')
  async fileUrl(@Param('id', ParseUUIDPipe) id: string, @Param('fileId', ParseUUIDPipe) fileId: string, @CurrentActor() a: Actor) {
    return ok(await this.uc.viewFile(id, fileId, a));
  }
}
