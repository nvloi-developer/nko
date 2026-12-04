import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { randomUUID } from 'node:crypto';
import { Actor } from '../../../shared/domain/actor';
import { assertSuperAdmin } from '../../../shared/domain/assignment-scope';
import { AuditAction } from '../../../shared/domain/constants/enums';
import { DOSSIER_FILE_VIEW_TTL_SECONDS } from '../../../shared/domain/constants/limits';
import { NotFoundError, ValidationError } from '../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { PRIVATE_FILE_STORAGE, PrivateFileStorage } from '../../../shared/application/ports/private-file-storage.port';
import { LIBRARY_STORE, LibraryStore, RequirementRule } from './config.ports';
import { fileExtension, formPathFor } from './file-paths';

/** Document library + requirement matrix (super admin). Changes only affect dossiers created afterwards. */
@Injectable()
export class LibraryUseCase {
  constructor(
    @Inject(LIBRARY_STORE) private readonly store: LibraryStore,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(PRIVATE_FILE_STORAGE) private readonly storage: PrivateFileStorage,
  ) {}

  async listTypes(includeInactive: boolean) {
    const rows = await this.store.listTypes(includeInactive);
    return rows.map(({ formFilePath, ...t }) => ({ ...t, hasForm: !!formFilePath }));
  }

  private async type(id: string) {
    const t = await this.store.findType(id);
    if (!t) throw new NotFoundError('document_type', id);
    return t;
  }

  @Transactional()
  async createType(input: { name: string; guide?: string | null }, actor: Actor): Promise<string> {
    assertSuperAdmin(actor);
    const name = input.name.trim();
    if (!name) throw new ValidationError('Name is required', { field: 'name' });
    const id = await this.store.createType(name, input.guide?.trim() || null);
    await this.audit.record({ actor, action: AuditAction.CREATE, resource: 'document_type', resourceId: id, summary: `Thêm loại giấy tờ “${name}”` });
    return id;
  }

  @Transactional()
  async updateType(id: string, input: { name?: string; guide?: string | null; isActive?: boolean }, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    const t = await this.type(id);
    if (input.name !== undefined && !input.name.trim()) throw new ValidationError('Name is required', { field: 'name' });
    await this.store.updateType(id, {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.guide !== undefined ? { guide: input.guide?.trim() || null } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    });
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'document_type', resourceId: id, summary: `Sửa loại giấy tờ “${t.name}”`, after: { ...input } });
  }

  async requestFormUpload(id: string, fileName: string, actor: Actor) {
    assertSuperAdmin(actor);
    await this.type(id);
    return this.storage.createUpload(formPathFor(id, randomUUID(), fileExtension(fileName)));
  }

  @Transactional()
  async setForm(id: string, form: { path: string; fileName: string } | null, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    const t = await this.type(id);
    if (form) {
      if (!form.path.startsWith(`forms/${id}/`)) throw new ValidationError('Invalid file path', { field: 'path' });
      if (!(await this.storage.exists(form.path))) throw new ValidationError('File was not uploaded', { field: 'path' });
    }
    await this.store.updateType(id, { formFilePath: form?.path ?? null, formFileName: form?.fileName ?? null });
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'document_type', resourceId: id, summary: `${form ? 'Cập nhật' : 'Gỡ'} biểu mẫu “${t.name}”` });
  }

  /** Blank forms are templates, not personal data: any signed-in staff may download them. */
  async formUrl(id: string): Promise<{ url: string; expiresIn: number }> {
    const t = await this.type(id);
    if (!t.formFilePath) throw new NotFoundError('document_form', id);
    return { url: await this.storage.createViewUrl(t.formFilePath, DOSSIER_FILE_VIEW_TTL_SECONDS, t.formFileName ?? undefined), expiresIn: DOSSIER_FILE_VIEW_TTL_SECONDS };
  }

  matrix(): Promise<RequirementRule[]> {
    return this.store.matrix();
  }

  /** Replaces the whole matrix in one transaction. */
  @Transactional()
  async saveMatrix(rules: RequirementRule[], actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    const keys = new Set<string>();
    for (const r of rules) {
      const k = `${r.track}|${r.studyLevel}|${r.documentTypeId}`;
      if (keys.has(k)) throw new ValidationError('Duplicate rule', { rule: r });
      keys.add(k);
    }
    const ids = [...new Set(rules.map((r) => r.documentTypeId))];
    if ((await this.store.countTypes(ids)) !== ids.length) throw new ValidationError('Unknown document type in the matrix');
    await this.store.replaceMatrix(rules);
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'document_requirement', summary: `Lưu bộ giấy tờ (${rules.length} ô)` });
  }
}
