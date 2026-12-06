import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Readable } from 'node:stream';
import { Actor } from '../../../shared/domain/actor';
import {
  AuditAction, LeadActivityType, LeadSource, Locale, MANUAL_LEAD_ACTIVITY_TYPES, MANUAL_LEAD_SOURCES, StudyLevel, Track, VisaType,
} from '../../../shared/domain/constants/enums';
import { assertInScope, assertSuperAdmin, assigneeScope } from '../../../shared/domain/assignment-scope';
import { vnToday } from '../../../shared/domain/vn-date';
import { EXPORT_MAX_ROWS, MAX_COMPARE_SCHOOLS } from '../../../shared/domain/constants/limits';
import { ConflictError, NotFoundError, ValidationError } from '../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { CLOCK, Clock } from '../../../shared/application/ports/clock.port';
import { SPREADSHEET_EXPORTER, SpreadsheetExporter } from '../../../shared/application/ports/spreadsheet-exporter.port';
import { Paginated } from '../../../shared/application/paginated';
import { LeadStatusChange, normalizePhone, resolveLeadStatusChange, shouldMergeInto, visaFromStudyLevel } from '../domain/lead';
import { LEAD_REPOSITORY, LeadDetail, LeadFilter, LeadListItem, LeadRepository, LeadSummary, NewInterest } from './lead.ports';
import { LEAD_EXPORT_COLUMNS } from './lead-export.columns';

export interface SubmitLeadInput {
  fullName: string;
  phone: string;
  track: Track;
  studyLevel: StudyLevel;
  visaType?: VisaType;
  source: LeadSource;
  servicePackageId?: string | null;
  schoolIds?: string[];
  postId?: string | null;
  consent: boolean;
  locale: Locale;
}

/** POST /public/leads — create or merge (v0.6) in ONE transaction with an advisory lock on the phone. */
@Injectable()
export class SubmitLeadUseCase {
  constructor(
    @Inject(LEAD_REPOSITORY) private readonly leads: LeadRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  @Transactional()
  async execute(input: SubmitLeadInput, actor: Actor | null): Promise<{ merged: boolean }> {
    if (!input.consent) throw new ValidationError('Consent is required', { field: 'consent' });
    const fullName = input.fullName.trim();
    if (fullName.length < 2) throw new ValidationError('Full name is required', { field: 'fullName' });
    const schoolIds = [...new Set(input.schoolIds ?? [])];
    if (schoolIds.length > MAX_COMPARE_SCHOOLS) throw new ValidationError(`At most ${MAX_COMPARE_SCHOOLS} schools`);
    const packageId = input.servicePackageId ?? null;
    const postId = input.postId ?? null;
    const invalid = await this.leads.findInvalidTargets(packageId, schoolIds, postId);
    if (invalid.length) throw new ValidationError('Unknown service package, school or post', { ids: invalid });

    const now = this.clock.now();
    const phoneNormalized = normalizePhone(input.phone);
    const contact = {
      fullName, phone: input.phone.trim(), phoneNormalized, track: input.track, studyLevel: input.studyLevel,
      visaType: input.visaType ?? visaFromStudyLevel(input.studyLevel), locale: input.locale,
    };
    // one interest row per school (compare page) — or one row for package / home form
    const interests: NewInterest[] = schoolIds.length
      ? schoolIds.map((schoolId) => ({ source: input.source, schoolId, servicePackageId: null, postId, locale: input.locale }))
      : [{ source: input.source, schoolId: null, servicePackageId: packageId, postId, locale: input.locale }];

    await this.leads.lockPhone(phoneNormalized);
    const candidate = await this.leads.findLatestByPhone(phoneNormalized);
    const merged = shouldMergeInto(candidate, now);
    const leadId = merged && candidate
      ? (await this.leads.mergeContact(candidate.id, contact, now, actor?.id ?? null, now), candidate.id)
      : await this.leads.create(contact, input.source, now, actor?.id ?? null, now);
    await this.leads.addInterests(leadId, interests, now);
    return { merged };
  }
}

export interface CreateLeadInput {
  fullName: string;
  phone: string;
  email?: string | null;
  track: Track;
  studyLevel: StudyLevel;
  source: LeadSource;
  note?: string | null;
  /** super_admin only; an admin's lead is always theirs. */
  assigneeId?: string | null;
}

type ListInput = Omit<LeadFilter, 'now' | 'today' | 'scopeAssigneeId'>;

@Injectable()
export class AdminLeadsUseCase {
  constructor(
    @Inject(LEAD_REPOSITORY) private readonly leads: LeadRepository,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(SPREADSHEET_EXPORTER) private readonly exporter: SpreadsheetExporter,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  private scoped<T extends object>(f: T, actor: Actor) {
    const now = this.clock.now();
    return { ...f, now, today: vnToday(now), scopeAssigneeId: assigneeScope(actor) };
  }

  list(filter: ListInput, actor: Actor): Promise<Paginated<LeadListItem>> {
    if (filter.tab === 'unassigned' && !actor.isSuperAdmin) filter = { ...filter, tab: 'all' };
    return this.leads.list(this.scoped(filter, actor));
  }

  summary(filter: Omit<ListInput, 'page' | 'pageSize' | 'status'>, actor: Actor): Promise<LeadSummary> {
    return this.leads.summary(this.scoped(filter, actor));
  }

  async get(id: string, actor: Actor): Promise<LeadDetail> {
    const now = this.clock.now();
    const lead = await this.leads.findById(id, now, vnToday(now));
    if (!lead) throw new NotFoundError('lead', id);
    assertInScope(actor, lead.assignee?.id ?? null, 'lead', id);
    return lead;
  }

  /** Lead typed in by staff (hotline, walk-in…). An admin's own lead is assigned to them. */
  @Transactional()
  async create(input: CreateLeadInput, actor: Actor): Promise<string> {
    if (!MANUAL_LEAD_SOURCES.includes(input.source)) throw new ValidationError('Pick a manual source', { field: 'source' });
    const fullName = input.fullName.trim();
    if (fullName.length < 2) throw new ValidationError('Full name is required', { field: 'fullName' });
    let assigneeId: string | null = actor.isSuperAdmin ? (input.assigneeId ?? null) : actor.id;
    if (actor.isSuperAdmin && input.assigneeId === undefined) assigneeId = null;
    if (assigneeId && assigneeId !== actor.id && !(await this.leads.isStaff(assigneeId))) {
      throw new ValidationError('Assignee must be an active admin', { field: 'assigneeId' });
    }
    const now = this.clock.now();
    const phoneNormalized = normalizePhone(input.phone);
    const id = await this.leads.createManual({
      contact: {
        fullName, phone: input.phone.trim(), phoneNormalized, track: input.track, studyLevel: input.studyLevel,
        visaType: visaFromStudyLevel(input.studyLevel), locale: 'vi',
      },
      email: input.email?.trim().toLowerCase() || null, source: input.source, note: input.note?.trim() || null,
      assigneeId, createdById: actor.id,
    }, now);
    await this.leads.addActivity(id, { actorId: actor.id, type: 'CREATED', toStatus: 'NEW' }, now);
    await this.audit.record({ actor, action: AuditAction.CREATE, resource: 'lead', resourceId: id, summary: `Tạo lead ${fullName}`, after: { source: input.source, assigneeId } });
    return id;
  }

  @Transactional()
  async changeStatus(id: string, change: LeadStatusChange, actor: Actor): Promise<void> {
    const lead = await this.get(id, actor);
    if (lead.status === 'CONVERTED') throw new ConflictError('LEAD_CONVERTED', 'Lead already has a dossier');
    const data = resolveLeadStatusChange(change);
    const updated = await this.leads.updateStatus(id, lead.status, data);
    if (!updated) throw new ConflictError('LEAD_CHANGED', 'Lead was changed by someone else — reload');
    const note = data.status === 'LOST' ? data.lostReason : null;
    await this.leads.addActivity(id, { actorId: actor.id, type: 'STATUS_CHANGE', fromStatus: lead.status, toStatus: data.status, note }, this.clock.now());
    await this.audit.record({
      actor, action: AuditAction.STATUS_CHANGE, resource: 'lead', resourceId: id,
      summary: `Đổi trạng thái lead ${lead.status} → ${data.status}`, before: { status: lead.status }, after: { ...data },
    });
  }

  /** super_admin only: give the lead to a consultant (or take it back). */
  @Transactional()
  async assign(id: string, assigneeId: string | null, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    const lead = await this.get(id, actor);
    if (assigneeId && !(await this.leads.isStaff(assigneeId))) throw new ValidationError('Assignee must be an active admin', { field: 'assigneeId' });
    if ((lead.assignee?.id ?? null) === assigneeId) return;
    await this.leads.updateAssignee(id, assigneeId);
    await this.leads.addActivity(id, { actorId: actor.id, type: 'ASSIGN', note: assigneeId }, this.clock.now());
    await this.audit.record({
      actor, action: AuditAction.UPDATE, resource: 'lead', resourceId: id, summary: 'Giao lead cho tư vấn viên',
      before: { assigneeId: lead.assignee?.id ?? null }, after: { assigneeId },
    });
  }

  @Transactional()
  async setNextContact(id: string, at: Date | null, actor: Actor): Promise<void> {
    await this.get(id, actor);
    await this.leads.updateNextContact(id, at);
  }

  @Transactional()
  async addActivity(id: string, type: LeadActivityType, note: string, actor: Actor): Promise<void> {
    if (!MANUAL_LEAD_ACTIVITY_TYPES.includes(type)) throw new ValidationError('Unknown activity type', { field: 'type' });
    const clean = note.trim();
    if (!clean) throw new ValidationError('Note is required', { field: 'note' });
    await this.get(id, actor);
    await this.leads.addActivity(id, { actorId: actor.id, type, note: clean }, this.clock.now());
  }

  @Transactional()
  async updateNote(id: string, note: string | null, actor: Actor): Promise<void> {
    const lead = await this.get(id, actor);
    const clean = note?.trim() || null;
    await this.leads.updateNote(id, clean);
    await this.audit.record({
      actor, action: AuditAction.UPDATE, resource: 'lead', resourceId: id,
      summary: 'Cập nhật ghi chú nội bộ lead', before: { internalNote: lead.internalNote }, after: { internalNote: clean },
    });
  }

  /** Audit row is committed first (EXPORT), then the workbook streams. */
  async export(filter: Omit<ListInput, 'page' | 'pageSize'>, actor: Actor): Promise<Readable> {
    const scoped = this.scoped(filter, actor);
    await this.recordExport(scoped, actor);
    return this.exporter.export('Leads', LEAD_EXPORT_COLUMNS, this.leads.iterate(scoped, EXPORT_MAX_ROWS));
  }

  @Transactional()
  private async recordExport(filter: Omit<LeadFilter, 'page' | 'pageSize'>, actor: Actor): Promise<void> {
    const { total } = await this.leads.list({ ...filter, page: 1, pageSize: 1 });
    const { now: _n, today: _t, ...shown } = filter;
    await this.audit.record({
      actor, action: AuditAction.EXPORT, resource: 'lead', summary: `Xuất Excel ${Math.min(total, EXPORT_MAX_ROWS)} lead`,
      after: { filter: JSON.parse(JSON.stringify(shown)), rows: Math.min(total, EXPORT_MAX_ROWS) },
    });
  }
}
