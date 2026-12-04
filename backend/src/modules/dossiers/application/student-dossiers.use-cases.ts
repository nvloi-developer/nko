import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { randomUUID } from 'node:crypto';
import { Actor } from '../../../shared/domain/actor';
import { DOSSIER_FILE_VIEW_TTL_SECONDS } from '../../../shared/domain/constants/limits';
import { ConflictError, NotFoundError, ValidationError } from '../../../shared/domain/domain-error';
import { CLOCK, Clock } from '../../../shared/application/ports/clock.port';
import { PRIVATE_FILE_STORAGE, PrivateFileStorage } from '../../../shared/application/ports/private-file-storage.port';
import { trackStatuses } from '../domain/status-flow';
import { STUDENT_DOSSIER_STORE, StudentDossierStore } from './config.ports';
import { DOSSIER_REPOSITORY, DossierRepository } from './dossier.ports';
import { fileExtension, storagePathFor } from './file-paths';
import { UploadRequest } from './dossier.use-cases';

/** Event types a student sees (internal notes and edits stay hidden; a call shows without its note). */
const STUDENT_EVENT_TYPES = new Set(['CREATED', 'STATUS_CHANGE', 'CALL', 'EMAIL', 'FLAG', 'WITHDRAWN', 'DOCUMENT', 'REASSIGNED', 'RELINKED']);

/** Website account → "Hồ sơ du học" tab. A student only ever reaches dossiers linked to their account. */
@Injectable()
export class StudentDossiersUseCase {
  constructor(
    @Inject(STUDENT_DOSSIER_STORE) private readonly store: StudentDossierStore,
    @Inject(DOSSIER_REPOSITORY) private readonly repo: DossierRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(PRIVATE_FILE_STORAGE) private readonly storage: PrivateFileStorage,
  ) {}

  /** Lists my dossiers. Unlinked dossiers carrying my (verified) account email are linked on the way. */
  @Transactional()
  async list(actor: Actor) {
    if (actor.email) await this.store.autoLink(actor.id, actor.email, this.clock.now());
    return this.store.list(actor.id);
  }

  private async own(id: string, actor: Actor) {
    const d = await this.store.own(id, actor.id);
    if (!d) throw new NotFoundError('dossier', id);
    return d;
  }

  async get(id: string, actor: Actor) {
    await this.own(id, actor);
    const d = await this.store.view(id);
    const all = await this.repo.statuses();
    const steps = trackStatuses(all, d.track).map((s) => ({ id: s.id, name: s.name, phase: s.phase, kind: s.kind, branchGroup: s.branchGroup, isSetback: s.isSetback }));
    const current = all.find((s) => s.id === d.statusId);
    const { statusId: _s, events, ...rest } = d;
    return {
      ...rest,
      status: current ? { id: current.id, name: current.name, phase: current.phase, kind: current.kind } : null,
      steps,
      events: events
        .filter((e) => STUDENT_EVENT_TYPES.has(e.type) && (!e.isInternal || e.type === 'CALL'))
        .map((e) => ({
          id: e.id, type: e.type, fromStatusId: e.fromStatusId, toStatusId: e.toStatusId, createdAt: e.createdAt,
          // call notes are internal: the student only learns that NKO called
          note: e.type === 'CALL' ? null : e.note,
          meta: e.type === 'FLAG' || e.type === 'DOCUMENT' ? e.meta : null,
        })),
    };
  }

  /** The student must agree before the first upload (stored once per dossier). */
  @Transactional()
  async consent(id: string, actor: Actor): Promise<void> {
    const d = await this.own(id, actor);
    if (d.uploadConsentedAt) return;
    await this.store.setConsent(id, this.clock.now());
  }

  private async uploadable(id: string, documentId: string, actor: Actor) {
    const d = await this.own(id, actor);
    if (!d.uploadConsentedAt) throw new ValidationError('Please agree to the document-processing terms first', { field: 'consent' });
    if (d.closedAt) throw new ConflictError('DOSSIER_CLOSED', 'Dossier is closed');
    const doc = await this.repo.findDocument(id, documentId);
    if (!doc) throw new NotFoundError('dossier_document', documentId);
    if (doc.status === 'APPROVED') throw new ConflictError('DOCUMENT_APPROVED', 'This document is already approved');
    return doc;
  }

  async requestUpload(id: string, documentId: string, file: UploadRequest, actor: Actor) {
    await this.uploadable(id, documentId, actor);
    return this.storage.createUpload(storagePathFor(id, documentId, randomUUID(), fileExtension(file.fileName)));
  }

  @Transactional()
  async confirmUpload(id: string, documentId: string, file: UploadRequest & { path: string }, actor: Actor): Promise<string> {
    const doc = await this.uploadable(id, documentId, actor);
    if (!file.path.startsWith(`dossiers/${id}/${documentId}/`)) throw new ValidationError('Invalid file path', { field: 'path' });
    if (!(await this.storage.exists(file.path))) throw new ValidationError('File was not uploaded', { field: 'path' });
    const now = this.clock.now();
    const fileId = await this.repo.addFile({ documentId, storagePath: file.path, fileName: file.fileName, mimeType: file.contentType, sizeBytes: file.size, uploadedById: actor.id, byStudent: true }, now);
    await this.repo.setDocumentStatus(documentId, 'SUBMITTED', null, now);
    await this.store.bumpVersion(id);
    await this.repo.addEvent({ dossierId: id, actorId: actor.id, byStudent: true, type: 'DOCUMENT', note: `Học viên tải lên “${doc.name}”`, meta: { documentId, fileId, action: 'UPLOAD' } }, now);
    return fileId;
  }

  @Transactional()
  async viewFile(id: string, fileId: string, actor: Actor) {
    await this.own(id, actor);
    const f = await this.repo.findFile(id, fileId);
    if (!f) throw new NotFoundError('dossier_file', fileId);
    await this.repo.logFileAccess(f.id, actor.id, this.clock.now());
    return { url: await this.storage.createViewUrl(f.storagePath, DOSSIER_FILE_VIEW_TTL_SECONDS), expiresIn: DOSSIER_FILE_VIEW_TTL_SECONDS };
  }

  /** Blank form of a document in my dossier. */
  async formUrl(id: string, documentId: string, actor: Actor) {
    await this.own(id, actor);
    const form = await this.store.formOf(id, documentId);
    if (!form) throw new NotFoundError('document_form', documentId);
    return { url: await this.storage.createViewUrl(form.path, DOSSIER_FILE_VIEW_TTL_SECONDS, form.fileName ?? undefined), expiresIn: DOSSIER_FILE_VIEW_TTL_SECONDS };
  }
}
