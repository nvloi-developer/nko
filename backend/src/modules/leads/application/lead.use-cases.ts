import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Readable } from 'node:stream';
import { Actor } from '../../../shared/domain/actor';
import { AuditAction, LeadSource, LeadStatus, Locale, StudyLevel, Track, VisaType } from '../../../shared/domain/constants/enums';
import { EXPORT_MAX_ROWS, MAX_COMPARE_SCHOOLS } from '../../../shared/domain/constants/limits';
import { ConflictError, NotFoundError, ValidationError } from '../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { CLOCK, Clock } from '../../../shared/application/ports/clock.port';
import { SPREADSHEET_EXPORTER, SpreadsheetExporter } from '../../../shared/application/ports/spreadsheet-exporter.port';
import { Paginated } from '../../../shared/application/paginated';
import { assertLeadTransition, normalizePhone, shouldMergeInto, visaFromStudyLevel } from '../domain/lead';
import { LEAD_REPOSITORY, LeadDetail, LeadFilter, LeadListItem, LeadRepository, NewInterest } from './lead.ports';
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
    const invalid = await this.leads.findInvalidTargets(packageId, schoolIds);
    if (invalid.length) throw new ValidationError('Unknown service package or school', { ids: invalid });

    const now = this.clock.now();
    const phoneNormalized = normalizePhone(input.phone);
    const contact = {
      fullName, phone: input.phone.trim(), phoneNormalized, track: input.track, studyLevel: input.studyLevel,
      visaType: input.visaType ?? visaFromStudyLevel(input.studyLevel), locale: input.locale,
    };
    // one interest row per school (compare page) — or one row for package / home form
    const interests: NewInterest[] = schoolIds.length
      ? schoolIds.map((schoolId) => ({ source: input.source, schoolId, servicePackageId: null, locale: input.locale }))
      : [{ source: input.source, schoolId: null, servicePackageId: packageId, locale: input.locale }];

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

@Injectable()
export class AdminLeadsUseCase {
  constructor(
    @Inject(LEAD_REPOSITORY) private readonly leads: LeadRepository,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(SPREADSHEET_EXPORTER) private readonly exporter: SpreadsheetExporter,
  ) {}

  list(filter: LeadFilter): Promise<Paginated<LeadListItem>> {
    return this.leads.list(filter);
  }

  async get(id: string): Promise<LeadDetail> {
    const lead = await this.leads.findById(id);
    if (!lead) throw new NotFoundError('lead', id);
    return lead;
  }

  @Transactional()
  async changeStatus(id: string, to: LeadStatus, actor: Actor): Promise<void> {
    const lead = await this.get(id);
    assertLeadTransition(lead.status, to);
    const updated = await this.leads.updateStatus(id, lead.status, to);
    if (!updated) throw new ConflictError('LEAD_CHANGED', 'Lead was changed by someone else — reload');
    await this.audit.record({
      actor, action: AuditAction.STATUS_CHANGE, resource: 'lead', resourceId: id,
      summary: `Đổi trạng thái lead ${lead.status} → ${to}`, before: { status: lead.status }, after: { status: to },
    });
  }

  @Transactional()
  async updateNote(id: string, note: string | null, actor: Actor): Promise<void> {
    const lead = await this.get(id);
    const clean = note?.trim() || null;
    await this.leads.updateNote(id, clean);
    await this.audit.record({
      actor, action: AuditAction.UPDATE, resource: 'lead', resourceId: id,
      summary: 'Cập nhật ghi chú nội bộ lead', before: { internalNote: lead.internalNote }, after: { internalNote: clean },
    });
  }

  /** Audit row is committed first (EXPORT), then the workbook streams. */
  async export(filter: Omit<LeadFilter, 'page' | 'pageSize'>, actor: Actor): Promise<Readable> {
    await this.recordExport(filter, actor);
    return this.exporter.export('Leads', LEAD_EXPORT_COLUMNS, this.leads.iterate(filter, EXPORT_MAX_ROWS));
  }

  @Transactional()
  private async recordExport(filter: Omit<LeadFilter, 'page' | 'pageSize'>, actor: Actor): Promise<void> {
    const { total } = await this.leads.list({ ...filter, page: 1, pageSize: 1 });
    await this.audit.record({
      actor, action: AuditAction.EXPORT, resource: 'lead', summary: `Xuất Excel ${Math.min(total, EXPORT_MAX_ROWS)} lead`,
      after: { filter: JSON.parse(JSON.stringify(filter)), rows: Math.min(total, EXPORT_MAX_ROWS) },
    });
  }
}
