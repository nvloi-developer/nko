import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Actor } from '../../../shared/domain/actor';
import { assertSuperAdmin } from '../../../shared/domain/assignment-scope';
import { AuditAction, DossierPhase } from '../../../shared/domain/constants/enums';
import { ConflictError, NotFoundError, ValidationError } from '../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { StatusDef, validateStatusConfig } from '../domain/status-flow';
import { STATUS_CONFIG_STORE, StatusConfigStore, StatusWrite } from './config.ports';

const DEFAULT_BODY = 'Chào {ten_hoc_vien},\n\nHồ sơ du học {ma_ho_so} của bạn vừa chuyển sang trạng thái: {trang_thai}.\n\nNếu cần hỗ trợ, bạn liên hệ tư vấn viên {tu_van_vien} qua số {sdt_tu_van} hoặc Zalo.\n\nTrân trọng,\nNKO – Du học Hàn Quốc';

/**
 * Super admin edits the status list. Every write re-checks the whole list before commit
 * (each track: starts with a normal status, keeps a success end and a failed end).
 */
@Injectable()
export class StatusConfigUseCase {
  constructor(
    @Inject(STATUS_CONFIG_STORE) private readonly store: StatusConfigStore,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
  ) {}

  /** With "used by N dossiers" — used rows can only be hidden. */
  async list(): Promise<(StatusDef & { usedCount: number })[]> {
    const [rows, used] = await Promise.all([this.store.all(), this.store.usage()]);
    return rows.map((r) => ({ ...r, usedCount: used.get(r.id) ?? 0 }));
  }

  private async check(): Promise<void> {
    validateStatusConfig(await this.store.all());
  }

  @Transactional()
  async create(input: StatusWrite & { name: string; phase: DossierPhase }, actor: Actor): Promise<string> {
    assertSuperAdmin(actor);
    const name = input.name.trim();
    if (!name) throw new ValidationError('Name is required', { field: 'name' });
    if (input.forVn === false && input.forKr === false) throw new ValidationError('A status must be used by at least one track', { field: 'forVn' });
    const id = await this.store.insertBeforeEnds({
      name, phase: input.phase, forVn: input.forVn ?? true, forKr: input.forKr ?? true, requiresCall: input.requiresCall ?? false,
      emailEnabled: input.emailEnabled ?? true, emailSubject: input.emailSubject?.trim() || `[NKO] Hồ sơ {ma_ho_so}: ${name}`,
      emailBody: input.emailBody?.trim() || DEFAULT_BODY, kind: input.kind ?? 'NORMAL',
    });
    await this.check();
    await this.audit.record({ actor, action: AuditAction.CREATE, resource: 'dossier_status', resourceId: id, summary: `Thêm trạng thái hồ sơ “${name}”` });
    return id;
  }

  @Transactional()
  async update(id: string, input: StatusWrite, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    const before = await this.store.find(id);
    if (!before) throw new NotFoundError('dossier_status', id);
    if (input.name !== undefined && !input.name.trim()) throw new ValidationError('Name is required', { field: 'name' });
    if (!(input.forVn ?? before.forVn) && !(input.forKr ?? before.forKr)) throw new ValidationError('A status must be used by at least one track', { field: 'forVn' });
    for (const [flag, track] of [['forVn', 'STUDY_FROM_VN'], ['forKr', 'MAJOR_IN_KR']] as const) {
      if (input[flag] === false && before[flag]) {
        const inUse = await this.store.countOpenInTrack(id, track);
        if (inUse) throw new ConflictError('STATUS_IN_USE', `${inUse} open dossiers of this track are in this status`);
      }
    }
    if (input.isHidden === true) {
      const inUse = (await this.store.countOpenInTrack(id, 'STUDY_FROM_VN')) + (await this.store.countOpenInTrack(id, 'MAJOR_IN_KR'));
      if (inUse) throw new ConflictError('STATUS_IN_USE', `${inUse} open dossiers are in this status — move them first`);
    }
    if (input.guidePostId && !(await this.store.postExists(input.guidePostId))) throw new ValidationError('Unknown post', { field: 'guidePostId' });
    const data: StatusWrite = {
      ...input,
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.emailSubject !== undefined ? { emailSubject: input.emailSubject.trim() } : {}),
      ...(input.emailBody !== undefined ? { emailBody: input.emailBody.trim() } : {}),
    };
    await this.store.update(id, data);
    await this.check();
    const changed = Object.keys(input) as (keyof StatusWrite)[];
    await this.audit.record({
      actor, action: AuditAction.UPDATE, resource: 'dossier_status', resourceId: id, summary: `Sửa trạng thái hồ sơ “${before.name}”`,
      before: Object.fromEntries(changed.map((k) => [k, before[k]])), after: { ...data },
    });
  }

  /** Full order from the UI (up/down buttons). */
  @Transactional()
  async reorder(ids: string[], actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    const all = await this.store.all();
    if (ids.length !== all.length || new Set(ids).size !== ids.length || !all.every((s) => ids.includes(s.id))) {
      throw new ValidationError('Send every status id exactly once', { field: 'ids' });
    }
    await this.store.setOrder(ids);
    await this.check();
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'dossier_status', summary: 'Đổi thứ tự trạng thái hồ sơ' });
  }

  /** Only a status no dossier ever used can be deleted; otherwise hide it. */
  @Transactional()
  async remove(id: string, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    const s = await this.store.find(id);
    if (!s) throw new NotFoundError('dossier_status', id);
    if (await this.store.everUsed(id)) throw new ConflictError('STATUS_IN_USE', 'This status has been used — hide it instead');
    await this.store.delete(id);
    await this.check();
    await this.audit.record({ actor, action: AuditAction.DELETE, resource: 'dossier_status', resourceId: id, summary: `Xoá trạng thái hồ sơ “${s.name}”` });
  }

  templates() {
    return this.store.templates();
  }

  @Transactional()
  async updateTemplate(key: string, input: { enabled?: boolean; subject?: string; body?: string }, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    const t = await this.store.findTemplate(key);
    if (!t) throw new NotFoundError('email_template', key);
    if (input.subject !== undefined && !input.subject.trim()) throw new ValidationError('Subject is required', { field: 'subject' });
    await this.store.updateTemplate(key, {
      ...input, ...(input.subject !== undefined ? { subject: input.subject.trim() } : {}), ...(input.body !== undefined ? { body: input.body.trim() } : {}),
    });
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'email_template', resourceId: key, summary: `Sửa mẫu email “${t.name}”` });
  }
}
