import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { Actor } from '../../../shared/domain/actor';
import { assertInScope, assertSuperAdmin, assigneeScope } from '../../../shared/domain/assignment-scope';
import {
  AuditAction, DocumentRequirement, DossierFlag, EmailTemplateKey, IntakeMonth, StudyLevel, Track,
} from '../../../shared/domain/constants/enums';
import {
  DOSSIER_FILE_VIEW_TTL_SECONDS, DOSSIER_STALE_DAYS, DOSSIER_UNDO_WINDOW_MS, EXPORT_MAX_ROWS,
} from '../../../shared/domain/constants/limits';
import { ConflictError, NotFoundError, PermissionDeniedError, ValidationError } from '../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { CLOCK, Clock } from '../../../shared/application/ports/clock.port';
import { PRIVATE_FILE_STORAGE, PrivateFileStorage } from '../../../shared/application/ports/private-file-storage.port';
import { SPREADSHEET_EXPORTER, SpreadsheetExporter } from '../../../shared/application/ports/spreadsheet-exporter.port';
import { Paginated } from '../../../shared/application/paginated';
import { normalizePhone } from '../../leads/domain/lead';
import { formatDossierCode } from '../domain/dossier';
import { firstFailEnd, isBackward, isEndStatus, startStatus, StatusDef, trackStatuses } from '../domain/status-flow';
import { DossierMailer } from './dossier-mailer';
import {
  DOSSIER_REPOSITORY, DossierCore, DossierDetail, DossierFilter, DossierListItem, DossierRepository, DossierSummary,
} from './dossier.ports';
import { dossierExportColumns } from './dossier-export.columns';
import { fileExtension, storagePathFor } from './file-paths';

type ListInput = Omit<DossierFilter, 'staleBefore' | 'scopeAssigneeId'>;

export interface CreateDossierInput {
  leadId: string;
  track: Track;
  studyLevel: StudyLevel;
  email?: string | null;
  schoolId?: string | null;
  major?: string | null;
  intakeYear?: number | null;
  intakeMonth?: IntakeMonth | null;
}

export interface ChangeStatusInput {
  toStatusId: string;
  version: number;
  reason?: string | null;
  called?: boolean;
  callNote?: string | null;
}

export interface UpdateInfoInput {
  version: number;
  fullName?: string;
  phone?: string;
  email?: string | null;
  schoolId?: string | null;
  major?: string | null;
  intakeYear?: number | null;
  intakeMonth?: IntakeMonth | null;
}

export interface RelinkInput {
  schoolId?: string | null;
  major?: string | null;
  intakeYear?: number | null;
  intakeMonth?: IntakeMonth | null;
  keepPaid: boolean;
}

export interface UploadRequest {
  fileName: string;
  contentType: string;
  size: number;
}

/** Staff side of "Hồ sơ du học". Every read and write goes through the assignment scope. */
@Injectable()
export class AdminDossiersUseCase {
  constructor(
    @Inject(DOSSIER_REPOSITORY) private readonly repo: DossierRepository,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(PRIVATE_FILE_STORAGE) private readonly storage: PrivateFileStorage,
    @Inject(SPREADSHEET_EXPORTER) private readonly exporter: SpreadsheetExporter,
    private readonly mailer: DossierMailer,
  ) {}

  private scoped<T extends object>(f: T, actor: Actor) {
    const now = this.clock.now();
    return { ...f, staleBefore: new Date(now.getTime() - DOSSIER_STALE_DAYS * 86400_000), scopeAssigneeId: assigneeScope(actor) };
  }

  list(filter: ListInput, actor: Actor): Promise<Paginated<DossierListItem>> {
    return this.repo.list(this.scoped(filter, actor));
  }

  async summary(filter: Omit<ListInput, 'page' | 'pageSize' | 'phase'>, actor: Actor): Promise<DossierSummary> {
    const statuses = await this.repo.statuses();
    return this.repo.summary(this.scoped(filter, actor), new Map(statuses.map((s) => [s.id, s.phase])));
  }

  async get(id: string, actor: Actor): Promise<DossierDetail & { linkSuggestion: { id: string; email: string; fullName: string } | null; undo: { eventId: string; until: Date } | null }> {
    const d = await this.repo.findDetail(id);
    if (!d) throw new NotFoundError('dossier', id);
    assertInScope(actor, d.assignee?.id ?? null, 'dossier', id);
    const linkSuggestion = d.student ? null : await this.repo.findLinkSuggestion(d.email, safeNormalize(d.phone), d.phone);
    const last = d.events.find((e) => e.type === 'STATUS_CHANGE');
    const until = last ? new Date(last.createdAt.getTime() + DOSSIER_UNDO_WINDOW_MS) : null;
    const undo = last && until && !last.undoneAt && until > this.clock.now() && (actor.isSuperAdmin || last.actor?.id === actor.id)
      ? { eventId: last.id, until } : null;
    return { ...d, linkSuggestion, undo };
  }

  /** Locks the dossier and checks scope + optimistic version. */
  private async open(id: string, actor: Actor, opts: { version?: number; allowClosed?: boolean } = {}): Promise<DossierCore> {
    const d = await this.repo.lockCore(id);
    if (!d) throw new NotFoundError('dossier', id);
    assertInScope(actor, d.assigneeId, 'dossier', id);
    if (opts.version !== undefined && opts.version !== d.version) throw new ConflictError('DOSSIER_CHANGED', 'Dossier was changed by someone else — reload');
    if (!opts.allowClosed && d.closedAt) throw new ConflictError('DOSSIER_CLOSED', 'Dossier is closed');
    return d;
  }

  private async save(d: DossierCore, data: Parameters<DossierRepository['update']>[2]): Promise<void> {
    if (!(await this.repo.update(d.id, d.version, data))) throw new ConflictError('DOSSIER_CHANGED', 'Dossier was changed by someone else — reload');
    d.version += 1;
  }

  private statusOf(all: StatusDef[], id: string): StatusDef {
    const s = all.find((x) => x.id === id);
    if (!s) throw new NotFoundError('dossier_status', id);
    return s;
  }

  /** Preview for the "Tạo hồ sơ" dialog: start status, document count, account link. */
  async conversionPreview(leadId: string, track: Track, level: StudyLevel, actor: Actor) {
    const lead = await this.repo.findLeadForConversion(leadId);
    if (!lead || lead.status === 'CONVERTED') throw new NotFoundError('lead', leadId);
    assertInScope(actor, lead.assigneeId, 'lead', leadId);
    const start = startStatus(await this.repo.statuses(), track);
    const documents = await this.repo.countRequirements(track, level);
    const account = lead.userId ? { linked: true } : lead.email && (await this.repo.findStudentByEmail(lead.email)) ? { linked: true } : { linked: false };
    return { startStatus: { id: start.id, name: start.name }, documents, willLinkAccount: account.linked };
  }

  /** "Tạo hồ sơ" on a lead. The lead leaves the Leads screen (CONVERTED) but stays for metrics. */
  @Transactional()
  async createFromLead(input: CreateDossierInput, actor: Actor): Promise<{ id: string; code: string }> {
    const lead = await this.repo.findLeadForConversion(input.leadId);
    if (!lead) throw new NotFoundError('lead', input.leadId);
    assertInScope(actor, lead.assigneeId, 'lead', lead.id);
    if (lead.status === 'CONVERTED') throw new ConflictError('LEAD_CONVERTED', 'Lead already has a dossier');
    if (lead.status === 'LOST') throw new ConflictError('LEAD_LOST', 'Reopen the lead before creating a dossier');
    const now = this.clock.now();
    const all = await this.repo.statuses();
    const start = startStatus(all, input.track);
    const email = (input.email === undefined ? lead.email : input.email?.trim().toLowerCase()) || null;
    const studentId = lead.userId ?? (email ? (await this.repo.findStudentByEmail(email))?.id ?? null : null);
    const year = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric' }).format(now));
    const code = formatDossierCode(year, await this.repo.nextCode(year));
    const id = await this.repo.create({
      code, leadId: lead.id, studentId, fullName: lead.fullName, phone: lead.phone, phoneNormalized: lead.phoneNormalized, email,
      source: lead.source, track: input.track, studyLevel: input.studyLevel, schoolId: input.schoolId ?? null, major: input.major?.trim() || null,
      intakeYear: input.intakeYear ?? null, intakeMonth: input.intakeMonth ?? null, statusId: start.id, paid: start.marksPaid,
      assigneeId: lead.assigneeId, previousDossierId: null, createdById: actor.id,
    });
    const docs = await this.repo.snapshotDocuments(id, input.track, input.studyLevel);
    const eventId = await this.repo.addEvent({ dossierId: id, actorId: actor.id, type: 'CREATED', toStatusId: start.id, meta: { documents: docs, linked: !!studentId } }, now);
    await this.repo.markLeadConverted(lead.id, actor.id, now);
    if (start.emailEnabled) {
      const core = await this.repo.lockCore(id);
      if (core) await this.mailer.queue(core, { subject: start.emailSubject, body: start.emailBody }, start.name, eventId, now);
    }
    await this.audit.record({ actor, action: AuditAction.CREATE, resource: 'dossier', resourceId: id, summary: `Tạo hồ sơ ${code} từ lead`, after: { leadId: lead.id, code } });
    return { id, code };
  }

  /**
   * Moves the dossier. Forward jumps are allowed and logged; going back needs a reason; statuses that need
   * a call need the "đã gọi" tick and a call note. The email waits 5 minutes in the outbox (undo window).
   */
  @Transactional()
  async changeStatus(id: string, input: ChangeStatusInput, actor: Actor): Promise<{ eventId: string; undoUntil: Date; email: boolean }> {
    const d = await this.open(id, actor, { version: input.version });
    const all = await this.repo.statuses();
    const list = trackStatuses(all, d.track);
    const from = this.statusOf(all, d.statusId);
    const to = list.find((s) => s.id === input.toStatusId);
    if (!to) throw new ValidationError('Status is not part of this track', { field: 'toStatusId' });
    if (to.id === from.id) throw new ValidationError('Dossier is already in this status', { field: 'toStatusId' });
    const backward = isBackward(list, from, to);
    const reason = input.reason?.trim() || null;
    if (backward && !reason) throw new ValidationError('A reason is required to go back', { field: 'reason' });
    const callNote = input.callNote?.trim() || null;
    if (to.requiresCall && (!input.called || !callNote)) throw new ValidationError('Call the student and write a call note first', { field: 'callNote' });

    const now = this.clock.now();
    const paidBefore = d.paid;
    await this.save(d, {
      statusId: to.id, statusChangedAt: now, ...(to.marksPaid ? { paid: true } : {}), ...(isEndStatus(to) ? { closedAt: now } : {}),
    });
    if (to.requiresCall && callNote) {
      await this.repo.addEvent({ dossierId: id, actorId: actor.id, type: 'CALL', toStatusId: to.id, note: callNote, isInternal: true }, now);
    }
    const eventId = await this.repo.addEvent({
      dossierId: id, actorId: actor.id, type: 'STATUS_CHANGE', fromStatusId: from.id, toStatusId: to.id, note: reason,
      meta: { backward, paidBefore, closed: isEndStatus(to) },
    }, now);
    d.statusId = to.id;
    const email = to.emailEnabled ? await this.mailer.queue(d, { subject: to.emailSubject, body: to.emailBody }, to.name, eventId, now) : false;
    await this.audit.record({
      actor, action: AuditAction.STATUS_CHANGE, resource: 'dossier', resourceId: id, summary: `Hồ sơ ${d.code}: ${from.name} → ${to.name}`,
      before: { statusId: from.id }, after: { statusId: to.id, reason },
    });
    return { eventId: eventId.toString(), undoUntil: new Date(now.getTime() + DOSSIER_UNDO_WINDOW_MS), email };
  }

  /** Takes back the latest move within 5 minutes: restores the status and cancels the queued email. */
  @Transactional()
  async undo(id: string, eventId: string, actor: Actor): Promise<void> {
    const d = await this.open(id, actor, { allowClosed: true });
    const last = await this.repo.latestStatusEvent(id);
    const now = this.clock.now();
    if (!last || last.id.toString() !== eventId || last.undoneAt) throw new ConflictError('UNDO_NOT_AVAILABLE', 'Only the latest status change can be undone');
    if (now.getTime() - last.createdAt.getTime() > DOSSIER_UNDO_WINDOW_MS) throw new ConflictError('UNDO_EXPIRED', 'The 5-minute undo window has passed');
    if (!actor.isSuperAdmin && last.actorId !== actor.id) throw new PermissionDeniedError('Only the person who made the change can undo it');
    const event = await this.repo.findEvent(last.id);
    if (!event?.fromStatusId) throw new ConflictError('UNDO_NOT_AVAILABLE', 'Nothing to undo');
    const meta = event.meta ?? {};
    await this.save(d, {
      statusId: event.fromStatusId, statusChangedAt: now, paid: meta.paidBefore === true ? true : meta.paidBefore === false ? false : d.paid,
      ...(meta.closed ? { closedAt: null } : {}),
    });
    await this.repo.markEventUndone(last.id, now);
    await this.repo.cancelPendingEmails(last.id);
    await this.audit.record({ actor, action: AuditAction.STATUS_CHANGE, resource: 'dossier', resourceId: id, summary: `Hồ sơ ${d.code}: hoàn tác đổi trạng thái` });
  }

  /** Flags never change the step. Turning NEED_MORE on emails the student (template, after the undo window). */
  @Transactional()
  async setFlag(id: string, flag: DossierFlag, on: boolean, note: string | null, actor: Actor): Promise<void> {
    const d = await this.open(id, actor);
    const field = flag === 'NEED_MORE' ? 'needMore' : 'onHold';
    if (d[field] === on) return;
    const now = this.clock.now();
    await this.save(d, { [field]: on });
    const eventId = await this.repo.addEvent({ dossierId: id, actorId: actor.id, type: 'FLAG', note: note?.trim() || null, meta: { flag, on } }, now);
    if (on) {
      const all = await this.repo.statuses();
      const key = flag === 'NEED_MORE' ? EmailTemplateKey.NEED_MORE : 'ON_HOLD';
      await this.mailer.queueTemplate(d, key, this.statusOf(all, d.statusId).name, eventId, now);
    }
  }

  /** Exit "Đã rút" from any step. Counted apart from failed dossiers. */
  @Transactional()
  async withdraw(id: string, reason: string, note: string | null, actor: Actor): Promise<void> {
    const clean = reason.trim();
    if (!clean) throw new ValidationError('A reason is required', { field: 'reason' });
    const d = await this.open(id, actor);
    const now = this.clock.now();
    await this.save(d, { withdrawnAt: now, withdrawnReason: clean, closedAt: now });
    const eventId = await this.repo.addEvent({ dossierId: id, actorId: actor.id, type: 'WITHDRAWN', note: clean, meta: note?.trim() ? { note: note.trim() } : null }, now);
    await this.mailer.queueTemplate(d, EmailTemplateKey.WITHDRAWN, 'Đã rút', eventId, now);
    await this.audit.record({ actor, action: AuditAction.STATUS_CHANGE, resource: 'dossier', resourceId: id, summary: `Hồ sơ ${d.code}: học viên rút`, after: { reason: clean } });
  }

  /**
   * After a setback (rejected / visa refused): close this dossier as failed and open a linked one at the start,
   * copying the student, consultant, approved documents and (optionally) the paid flag.
   */
  @Transactional()
  async relink(id: string, input: RelinkInput, actor: Actor): Promise<{ id: string; code: string }> {
    const d = await this.open(id, actor);
    const all = await this.repo.statuses();
    const current = this.statusOf(all, d.statusId);
    if (!current.isSetback) throw new ConflictError('NOT_A_SETBACK', 'A linked dossier can only follow a rejection or a refused visa');
    const now = this.clock.now();
    const fail = firstFailEnd(all, d.track);
    const start = startStatus(all, d.track);
    await this.save(d, { statusId: fail.id, statusChangedAt: now, closedAt: now });
    const year = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric' }).format(now));
    const code = formatDossierCode(year, await this.repo.nextCode(year));
    const newId = await this.repo.create({
      code, leadId: d.leadId, studentId: d.studentId, fullName: d.fullName, phone: d.phone, phoneNormalized: safeNormalize(d.phone), email: d.email,
      source: d.source, track: d.track, studyLevel: d.studyLevel,
      schoolId: input.schoolId === undefined ? d.schoolId : input.schoolId, major: input.major === undefined ? d.major : input.major?.trim() || null,
      intakeYear: input.intakeYear === undefined ? d.intakeYear : input.intakeYear, intakeMonth: input.intakeMonth === undefined ? d.intakeMonth : input.intakeMonth,
      statusId: start.id, paid: d.paid && input.keepPaid, assigneeId: d.assigneeId, previousDossierId: d.id, createdById: actor.id,
    });
    await this.repo.snapshotDocuments(newId, d.track, d.studyLevel);
    const copied = await this.repo.copyApprovedDocuments(d.id, newId);
    await this.repo.addEvent({ dossierId: d.id, actorId: actor.id, type: 'STATUS_CHANGE', fromStatusId: current.id, toStatusId: fail.id, meta: { closed: true, relinkedTo: code } }, now);
    await this.repo.addEvent({ dossierId: d.id, actorId: actor.id, type: 'RELINKED', meta: { nextId: newId, nextCode: code } }, now);
    await this.repo.addEvent({ dossierId: newId, actorId: actor.id, type: 'CREATED', toStatusId: start.id, meta: { previousId: d.id, previousCode: d.code, copiedDocuments: copied } }, now);
    await this.audit.record({ actor, action: AuditAction.CREATE, resource: 'dossier', resourceId: newId, summary: `Tạo hồ sơ ${code} nối tiếp ${d.code}` });
    return { id: newId, code };
  }

  @Transactional()
  async reassign(id: string, assigneeId: string, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    const d = await this.open(id, actor, { allowClosed: true });
    if (d.assigneeId === assigneeId) return;
    if (!(await this.repo.isStaff(assigneeId))) throw new ValidationError('Assignee must be an active admin', { field: 'assigneeId' });
    await this.save(d, { assigneeId });
    await this.repo.addEvent({ dossierId: id, actorId: actor.id, type: 'REASSIGNED', meta: { from: d.assigneeId, to: assigneeId } }, this.clock.now());
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'dossier', resourceId: id, summary: `Đổi phụ trách hồ sơ ${d.code}`, before: { assigneeId: d.assigneeId }, after: { assigneeId } });
  }

  @Transactional()
  async addNote(id: string, note: string, actor: Actor): Promise<void> {
    const clean = note.trim();
    if (!clean) throw new ValidationError('Note is required', { field: 'note' });
    await this.open(id, actor, { allowClosed: true });
    await this.repo.addEvent({ dossierId: id, actorId: actor.id, type: 'NOTE', note: clean, isInternal: true }, this.clock.now());
  }

  @Transactional()
  async updateInfo(id: string, input: UpdateInfoInput, actor: Actor): Promise<void> {
    const d = await this.open(id, actor, { version: input.version, allowClosed: true });
    const data: Parameters<DossierRepository['update']>[2] = {};
    if (input.fullName !== undefined) {
      if (input.fullName.trim().length < 2) throw new ValidationError('Full name is required', { field: 'fullName' });
      data.fullName = input.fullName.trim();
    }
    if (input.phone !== undefined) {
      data.phone = input.phone.trim();
      data.phoneNormalized = normalizePhone(input.phone);
    }
    if (input.email !== undefined) data.email = input.email?.trim().toLowerCase() || null;
    if (input.schoolId !== undefined) data.schoolId = input.schoolId;
    if (input.major !== undefined) data.major = input.major?.trim() || null;
    if (input.intakeYear !== undefined) data.intakeYear = input.intakeYear;
    if (input.intakeMonth !== undefined) data.intakeMonth = input.intakeMonth;
    await this.save(d, data);
    await this.repo.addEvent({ dossierId: id, actorId: actor.id, type: 'EDITED', isInternal: true, meta: { fields: Object.keys(data) } }, this.clock.now());
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'dossier', resourceId: id, summary: `Sửa thông tin hồ sơ ${d.code}`, after: { fields: Object.keys(data) } });
  }

  /** Staff confirm a suggested web account (same phone/email, not auto-linked). */
  @Transactional()
  async linkStudent(id: string, studentId: string | null, actor: Actor): Promise<void> {
    const d = await this.open(id, actor, { allowClosed: true });
    if (studentId && !(await this.repo.isStudent(studentId))) throw new ValidationError('Not a student account', { field: 'studentId' });
    await this.save(d, { studentId });
    await this.repo.addEvent({ dossierId: id, actorId: actor.id, type: 'EDITED', isInternal: true, meta: { linkedStudent: studentId } }, this.clock.now());
  }

  // ───────────── documents ─────────────

  @Transactional()
  async addDocument(id: string, documentTypeId: string, requirement: DocumentRequirement, actor: Actor): Promise<string> {
    const d = await this.open(id, actor);
    const type = await this.repo.documentTypeExists(documentTypeId);
    if (!type) throw new NotFoundError('document_type', documentTypeId);
    const detail = await this.repo.findDetail(id);
    if (detail?.documents.some((x) => x.documentType.id === documentTypeId)) throw new ConflictError('DOCUMENT_EXISTS', 'Document already in this dossier');
    const docId = await this.repo.addDocument(id, documentTypeId, requirement);
    await this.save(d, {});
    await this.repo.addEvent({ dossierId: id, actorId: actor.id, type: 'DOCUMENT', note: `Thêm giấy tờ “${type.name}”`, meta: { documentId: docId, action: 'ADD' } }, this.clock.now());
    return docId;
  }

  /** Mark a document Đạt, or ask for a fix (feedback shown to the student; optionally raises NEED_MORE + email). */
  @Transactional()
  async reviewDocument(id: string, documentId: string, input: { approve: boolean; feedback?: string | null; raiseFlag?: boolean }, actor: Actor): Promise<void> {
    const d = await this.open(id, actor);
    const doc = await this.repo.findDocument(id, documentId);
    if (!doc) throw new NotFoundError('dossier_document', documentId);
    const feedback = input.feedback?.trim() || null;
    if (!input.approve && !feedback) throw new ValidationError('Tell the student what to fix', { field: 'feedback' });
    const now = this.clock.now();
    await this.repo.setDocumentStatus(documentId, input.approve ? 'APPROVED' : 'NEEDS_FIX', input.approve ? null : feedback, now);
    await this.save(d, {});
    await this.repo.addEvent({
      dossierId: id, actorId: actor.id, type: 'DOCUMENT',
      note: input.approve ? `“${doc.name}”: Đạt` : `“${doc.name}”: cần bổ sung – ${feedback}`,
      meta: { documentId, action: input.approve ? 'APPROVE' : 'NEEDS_FIX' },
    }, now);
    if (!input.approve && input.raiseFlag) await this.setFlag(id, 'NEED_MORE', true, null, actor);
  }

  @Transactional()
  async requestUpload(id: string, documentId: string, file: UploadRequest, actor: Actor) {
    await this.open(id, actor);
    const doc = await this.repo.findDocument(id, documentId);
    if (!doc) throw new NotFoundError('dossier_document', documentId);
    return this.storage.createUpload(storagePathFor(id, documentId, randomUUID(), fileExtension(file.fileName)));
  }

  /** Staff upload on the student's behalf: file row + document → "Đã nộp bản scan". */
  @Transactional()
  async confirmUpload(id: string, documentId: string, file: UploadRequest & { path: string }, actor: Actor): Promise<string> {
    const d = await this.open(id, actor);
    const doc = await this.repo.findDocument(id, documentId);
    if (!doc) throw new NotFoundError('dossier_document', documentId);
    if (!file.path.startsWith(`dossiers/${id}/${documentId}/`)) throw new ValidationError('Invalid file path', { field: 'path' });
    if (!(await this.storage.exists(file.path))) throw new ValidationError('File was not uploaded', { field: 'path' });
    const now = this.clock.now();
    const fileId = await this.repo.addFile({ documentId, storagePath: file.path, fileName: file.fileName, mimeType: file.contentType, sizeBytes: file.size, uploadedById: actor.id, byStudent: false }, now);
    if (doc.status === 'MISSING' || doc.status === 'NEEDS_FIX') await this.repo.setDocumentStatus(documentId, 'SUBMITTED', null, now);
    await this.save(d, {});
    await this.repo.addEvent({ dossierId: id, actorId: actor.id, type: 'DOCUMENT', note: `Tải lên “${doc.name}” thay học viên`, meta: { documentId, fileId, action: 'UPLOAD' } }, now);
    return fileId;
  }

  /** 60-second signed link; every view is logged. */
  @Transactional()
  async viewFile(id: string, fileId: string, actor: Actor): Promise<{ url: string; expiresIn: number }> {
    await this.open(id, actor, { allowClosed: true });
    const f = await this.repo.findFile(id, fileId);
    if (!f) throw new NotFoundError('dossier_file', fileId);
    await this.repo.logFileAccess(f.id, actor.id, this.clock.now());
    return { url: await this.storage.createViewUrl(f.storagePath, DOSSIER_FILE_VIEW_TTL_SECONDS), expiresIn: DOSSIER_FILE_VIEW_TTL_SECONDS };
  }

  async export(filter: Omit<ListInput, 'page' | 'pageSize'>, actor: Actor): Promise<Readable> {
    const scoped = this.scoped(filter, actor);
    const statuses = await this.repo.statuses();
    await this.recordExport(scoped, actor);
    return this.exporter.export('Ho so', dossierExportColumns(new Map(statuses.map((s) => [s.id, s.name]))), this.repo.iterate(scoped, EXPORT_MAX_ROWS));
  }

  @Transactional()
  private async recordExport(filter: Omit<DossierFilter, 'page' | 'pageSize'>, actor: Actor): Promise<void> {
    const { total } = await this.repo.list({ ...filter, page: 1, pageSize: 1 });
    const { staleBefore: _s, ...shown } = filter;
    await this.audit.record({
      actor, action: AuditAction.EXPORT, resource: 'dossier', summary: `Xuất Excel ${Math.min(total, EXPORT_MAX_ROWS)} hồ sơ`,
      after: { filter: JSON.parse(JSON.stringify(shown)), rows: Math.min(total, EXPORT_MAX_ROWS) },
    });
  }
}

function safeNormalize(phone: string): string {
  try {
    return normalizePhone(phone);
  } catch {
    return phone;
  }
}
