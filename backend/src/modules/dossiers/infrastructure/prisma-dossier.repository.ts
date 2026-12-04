import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Prisma } from '@prisma/client';
import { DocumentRequirement, DossierDocumentStatus, DossierPhase, StudyLevel, Track } from '../../../shared/domain/constants/enums';
import { Paginated } from '../../../shared/application/paginated';
import { PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { StatusDef } from '../domain/status-flow';
import {
  DOSSIER_TABS, DossierCore, DossierDetail, DossierFilter, DossierListItem, DossierRepository, DossierSummary, DossierTab,
  NewDossier, NewEvent, NewOutboxEmail,
} from '../application/dossier.ports';

const person = { select: { id: true, fullName: true } } as const;
const viName = { where: { locale: 'vi' as const }, select: { name: true } };
const listInclude = {
  school: { select: { id: true, translations: viName } },
  assignee: person,
  previousDossier: { select: { id: true, code: true } },
} satisfies Prisma.DossierInclude;
type ListRow = Prisma.DossierGetPayload<{ include: typeof listInclude }>;

type BaseFilter = Omit<DossierFilter, 'page' | 'pageSize'>;

const toListItem = (d: ListRow): DossierListItem => ({
  id: d.id, code: d.code, fullName: d.fullName, phone: d.phone, track: d.track, studyLevel: d.studyLevel,
  school: d.school ? { id: d.school.id, name: d.school.translations[0]?.name ?? '' } : null,
  major: d.major, intakeYear: d.intakeYear, intakeMonth: d.intakeMonth, statusId: d.statusId,
  needMore: d.needMore, onHold: d.onHold, paid: d.paid, withdrawnAt: d.withdrawnAt, closedAt: d.closedAt,
  assignee: d.assignee, previous: d.previousDossier, statusChangedAt: d.statusChangedAt, createdAt: d.createdAt,
});

@Injectable()
export class PrismaDossierRepository implements DossierRepository {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  private get tx() {
    return this.txHost.tx;
  }

  async statuses(): Promise<StatusDef[]> {
    return this.tx.dossierStatus.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  /** Per-year counter, row-locked by the upsert → no duplicate codes under concurrency. */
  async nextCode(year: number): Promise<number> {
    const rows = await this.tx.$queryRaw<{ last: number }[]>`
      INSERT INTO dossier_code_counters (year, last) VALUES (${year}, 1)
      ON CONFLICT (year) DO UPDATE SET last = dossier_code_counters.last + 1
      RETURNING last`;
    return rows[0].last;
  }

  private tabWhere(tab: DossierTab, f: BaseFilter): Prisma.DossierWhereInput {
    switch (tab) {
      case 'closed':
        return { closedAt: { not: null } };
      case 'need':
        return { closedAt: null, needMore: true };
      case 'hold':
        return { closedAt: null, onHold: true };
      case 'stale':
        return { closedAt: null, statusChangedAt: { lt: f.staleBefore } };
      default:
        return { closedAt: null };
    }
  }

  private where(f: BaseFilter, opts: { tab?: boolean } = {}): Prisma.DossierWhereInput {
    const and: Prisma.DossierWhereInput[] = [];
    if (f.scopeAssigneeId) and.push({ assigneeId: f.scopeAssigneeId });
    if (opts.tab !== false) and.push(this.tabWhere(f.tab ?? 'open', f));
    if (f.phase) and.push({ status: { phase: f.phase } });
    if (f.track) and.push({ track: f.track });
    if (f.statusId) and.push({ statusId: f.statusId });
    if (f.assigneeId === 'none') and.push({ assigneeId: null });
    else if (f.assigneeId) and.push({ assigneeId: f.assigneeId });
    if (f.intakeYear) and.push({ intakeYear: f.intakeYear });
    if (f.intakeMonth) and.push({ intakeMonth: f.intakeMonth });
    if (f.keyword?.trim()) {
      const k = f.keyword.trim();
      const digits = k.replace(/\D/g, '');
      and.push({
        OR: [
          { code: { contains: k, mode: 'insensitive' } },
          { fullName: { contains: k, mode: 'insensitive' } },
          { phone: { contains: k } },
          { email: { contains: k, mode: 'insensitive' } },
          ...(digits.length >= 3 ? [{ phoneNormalized: { contains: digits.replace(/^0/, '') } }] : []),
        ],
      });
    }
    return { AND: and };
  }

  private order(f: BaseFilter): Prisma.DossierOrderByWithRelationInput[] {
    return f.tab === 'stale' ? [{ statusChangedAt: 'asc' }, { id: 'asc' }] : [{ updatedAt: 'desc' }, { id: 'asc' }];
  }

  async list(f: DossierFilter): Promise<Paginated<DossierListItem>> {
    const where = this.where(f);
    const [total, rows] = await Promise.all([
      this.tx.dossier.count({ where }),
      this.tx.dossier.findMany({ where, orderBy: this.order(f), skip: (f.page - 1) * f.pageSize, take: f.pageSize, include: listInclude }),
    ]);
    return { total, page: f.page, pageSize: f.pageSize, items: rows.map(toListItem) };
  }

  async *iterate(f: BaseFilter, max: number): AsyncIterable<DossierListItem> {
    const where = this.where(f);
    const batch = 500;
    for (let skip = 0; skip < max; skip += batch) {
      const rows = await this.tx.dossier.findMany({ where, orderBy: this.order(f), skip, take: Math.min(batch, max - skip), include: listInclude });
      for (const r of rows) yield toListItem(r);
      if (rows.length < batch) return;
    }
  }

  async summary(f: Omit<DossierFilter, 'page' | 'pageSize' | 'phase'>, statusPhase: Map<string, DossierPhase>): Promise<DossierSummary> {
    const scopeOnly: BaseFilter = { staleBefore: f.staleBefore, scopeAssigneeId: f.scopeAssigneeId };
    const tabs = {} as Record<DossierTab, number>;
    for (const t of DOSSIER_TABS) tabs[t] = await this.tx.dossier.count({ where: this.where({ ...scopeOnly, tab: t }) });
    const groups = await this.tx.dossier.groupBy({ by: ['statusId'], where: this.where({ ...f, phase: undefined }), _count: { _all: true } });
    const phases: Partial<Record<DossierPhase, number>> = {};
    for (const g of groups) {
      const p = statusPhase.get(g.statusId);
      if (p) phases[p] = (phases[p] ?? 0) + g._count._all;
    }
    return { tabs, phases };
  }

  async findDetail(id: string): Promise<DossierDetail | null> {
    const d = await this.tx.dossier.findUnique({
      where: { id },
      include: {
        ...listInclude,
        student: { select: { id: true, email: true, fullName: true } },
        assignee: { select: { id: true, fullName: true, email: true, phone: true } },
        nextDossier: { select: { id: true, code: true } },
        documents: {
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          include: {
            documentType: { select: { id: true, name: true, guide: true, formFileName: true } },
            files: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, include: { uploadedBy: person } },
          },
        },
        events: { orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], include: { actor: person } },
      },
    });
    if (!d) return null;
    return {
      ...toListItem({ ...d, assignee: d.assignee ? { id: d.assignee.id, fullName: d.assignee.fullName } : null }),
      email: d.email, source: d.source, leadId: d.leadId, student: d.student, assigneeContact: d.assignee, next: d.nextDossier,
      withdrawnReason: d.withdrawnReason, uploadConsentedAt: d.uploadConsentedAt, version: d.version, updatedAt: d.updatedAt,
      documents: d.documents.map((doc) => ({
        id: doc.id, documentType: doc.documentType, requirement: doc.requirement, status: doc.status, feedback: doc.feedback, updatedAt: doc.updatedAt,
        files: doc.files.map((f) => ({ id: f.id, fileName: f.fileName, mimeType: f.mimeType, sizeBytes: f.sizeBytes, byStudent: f.byStudent, uploadedBy: f.uploadedBy, createdAt: f.createdAt })),
      })),
      events: d.events.map((e) => ({
        id: e.id.toString(), type: e.type, fromStatusId: e.fromStatusId, toStatusId: e.toStatusId, note: e.note, isInternal: e.isInternal,
        meta: (e.meta as Record<string, unknown> | null) ?? null, actor: e.actor, byStudent: e.byStudent, undoneAt: e.undoneAt, createdAt: e.createdAt,
      })),
    };
  }

  async lockCore(id: string): Promise<DossierCore | null> {
    const locked = await this.tx.$queryRaw<{ id: string }[]>`SELECT id FROM dossiers WHERE id = ${id}::uuid FOR UPDATE`;
    if (!locked.length) return null;
    const d = await this.tx.dossier.findUniqueOrThrow({ where: { id }, include: { school: { select: { translations: viName } } } });
    return {
      id: d.id, code: d.code, fullName: d.fullName, phone: d.phone, email: d.email, track: d.track, studyLevel: d.studyLevel,
      statusId: d.statusId, needMore: d.needMore, onHold: d.onHold, paid: d.paid, closedAt: d.closedAt, withdrawnAt: d.withdrawnAt,
      assigneeId: d.assigneeId, studentId: d.studentId, leadId: d.leadId, source: d.source, schoolId: d.schoolId,
      schoolName: d.school?.translations[0]?.name ?? null, major: d.major, intakeYear: d.intakeYear, intakeMonth: d.intakeMonth,
      previousDossierId: d.previousDossierId, uploadConsentedAt: d.uploadConsentedAt, version: d.version,
    };
  }

  async create(d: NewDossier): Promise<string> {
    const row = await this.tx.dossier.create({ data: d, select: { id: true } });
    return row.id;
  }

  async update(id: string, version: number, data: Parameters<DossierRepository['update']>[2]): Promise<boolean> {
    const r = await this.tx.dossier.updateMany({ where: { id, version }, data: { ...data, version: { increment: 1 } } });
    return r.count === 1;
  }

  async addEvent(e: NewEvent, at: Date): Promise<bigint> {
    const row = await this.tx.dossierEvent.create({
      data: {
        dossierId: e.dossierId, actorId: e.actorId, byStudent: e.byStudent ?? false, type: e.type, fromStatusId: e.fromStatusId ?? null,
        toStatusId: e.toStatusId ?? null, note: e.note ?? null, isInternal: e.isInternal ?? false,
        meta: (e.meta ?? undefined) as Prisma.InputJsonValue | undefined, createdAt: at,
      },
      select: { id: true },
    });
    return row.id;
  }

  async findEvent(id: bigint) {
    const e = await this.tx.dossierEvent.findUnique({ where: { id }, include: { actor: person } });
    if (!e) return null;
    return {
      id: e.id.toString(), dossierId: e.dossierId, actorId: e.actorId, type: e.type, fromStatusId: e.fromStatusId, toStatusId: e.toStatusId,
      note: e.note, isInternal: e.isInternal, meta: (e.meta as Record<string, unknown> | null) ?? null, actor: e.actor, byStudent: e.byStudent,
      undoneAt: e.undoneAt, createdAt: e.createdAt,
    };
  }

  async latestStatusEvent(dossierId: string) {
    return this.tx.dossierEvent.findFirst({
      where: { dossierId, type: 'STATUS_CHANGE' },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true, actorId: true, createdAt: true, undoneAt: true },
    });
  }

  async markEventUndone(id: bigint, at: Date): Promise<void> {
    await this.tx.dossierEvent.update({ where: { id }, data: { undoneAt: at } });
  }

  async queueEmail(e: NewOutboxEmail): Promise<void> {
    await this.tx.emailOutbox.create({ data: { ...e, status: 'PENDING' } });
  }

  async cancelPendingEmails(eventId: bigint): Promise<number> {
    const r = await this.tx.emailOutbox.updateMany({ where: { eventId, status: 'PENDING' }, data: { status: 'CANCELLED' } });
    return r.count;
  }

  async findLeadForConversion(leadId: string) {
    return this.tx.lead.findUnique({
      where: { id: leadId },
      select: { id: true, fullName: true, phone: true, phoneNormalized: true, email: true, track: true, studyLevel: true, source: true, status: true, assigneeId: true, userId: true },
    });
  }

  async markLeadConverted(leadId: string, actorId: string, at: Date): Promise<void> {
    const lead = await this.tx.lead.findUniqueOrThrow({ where: { id: leadId }, select: { status: true } });
    await this.tx.lead.update({ where: { id: leadId }, data: { status: 'CONVERTED', convertedAt: at } });
    await this.tx.leadActivity.create({ data: { leadId, actorId, type: 'CONVERTED', fromStatus: lead.status, toStatus: 'CONVERTED', createdAt: at } });
  }

  async findStudentByEmail(email: string) {
    return this.tx.profile.findFirst({ where: { email: { equals: email, mode: 'insensitive' }, role: 'student' }, select: { id: true } });
  }

  async findLinkSuggestion(email: string | null, phoneNormalized: string, phone: string) {
    const or: Prisma.ProfileWhereInput[] = [{ phone: phoneNormalized }, { phone }];
    if (email) or.push({ email: { equals: email, mode: 'insensitive' } });
    return this.tx.profile.findFirst({ where: { role: 'student', OR: or }, select: { id: true, email: true, fullName: true } });
  }

  async isStudent(profileId: string): Promise<boolean> {
    return !!(await this.tx.profile.findFirst({ where: { id: profileId, role: 'student' }, select: { id: true } }));
  }

  async isStaff(profileId: string): Promise<boolean> {
    return !!(await this.tx.profile.findFirst({ where: { id: profileId, role: { in: ['admin', 'super_admin'] }, isLocked: false }, select: { id: true } }));
  }

  async staffContact(profileId: string | null) {
    if (!profileId) return null;
    return this.tx.profile.findUnique({ where: { id: profileId }, select: { id: true, fullName: true, email: true, phone: true } });
  }

  async snapshotDocuments(dossierId: string, track: Track, level: StudyLevel): Promise<number> {
    const rules = await this.tx.documentRequirementRule.findMany({
      where: { track, studyLevel: level, documentType: { isActive: true } },
      include: { documentType: { select: { sortOrder: true } } },
    });
    rules.sort((a, b) => a.documentType.sortOrder - b.documentType.sortOrder);
    await this.tx.dossierDocument.createMany({
      data: rules.map((r, i) => ({ dossierId, documentTypeId: r.documentTypeId, requirement: r.requirement, sortOrder: i })),
    });
    return rules.length;
  }

  async countRequirements(track: Track, level: StudyLevel): Promise<number> {
    return this.tx.documentRequirementRule.count({ where: { track, studyLevel: level, documentType: { isActive: true } } });
  }

  async copyApprovedDocuments(fromId: string, toId: string): Promise<number> {
    const docs = await this.tx.dossierDocument.findMany({
      where: { dossierId: fromId, status: 'APPROVED' },
      include: { files: { where: { deletedAt: null } } },
    });
    for (const doc of docs) {
      const target = await this.tx.dossierDocument.upsert({
        where: { dossierId_documentTypeId: { dossierId: toId, documentTypeId: doc.documentTypeId } },
        create: { dossierId: toId, documentTypeId: doc.documentTypeId, requirement: doc.requirement, status: 'APPROVED', sortOrder: doc.sortOrder, reviewedAt: doc.reviewedAt },
        update: { status: 'APPROVED', feedback: null, reviewedAt: doc.reviewedAt },
        select: { id: true },
      });
      if (doc.files.length) {
        await this.tx.dossierFile.createMany({
          data: doc.files.map((f) => ({
            documentId: target.id, storagePath: f.storagePath, fileName: f.fileName, mimeType: f.mimeType, sizeBytes: f.sizeBytes,
            uploadedById: f.uploadedById, byStudent: f.byStudent, createdAt: f.createdAt,
          })),
        });
      }
    }
    return docs.length;
  }

  async findDocument(dossierId: string, documentId: string) {
    const d = await this.tx.dossierDocument.findFirst({ where: { id: documentId, dossierId }, include: { documentType: { select: { name: true } } } });
    return d ? { id: d.id, status: d.status, name: d.documentType.name } : null;
  }

  async addDocument(dossierId: string, documentTypeId: string, requirement: DocumentRequirement): Promise<string> {
    const max = await this.tx.dossierDocument.aggregate({ where: { dossierId }, _max: { sortOrder: true } });
    const row = await this.tx.dossierDocument.create({ data: { dossierId, documentTypeId, requirement, sortOrder: (max._max.sortOrder ?? -1) + 1 }, select: { id: true } });
    return row.id;
  }

  async documentTypeExists(id: string) {
    return this.tx.documentType.findFirst({ where: { id, isActive: true }, select: { name: true } });
  }

  async setDocumentStatus(documentId: string, status: DossierDocumentStatus, feedback: string | null, at: Date): Promise<void> {
    await this.tx.dossierDocument.update({
      where: { id: documentId },
      data: { status, feedback, ...(status === 'APPROVED' || status === 'NEEDS_FIX' ? { reviewedAt: at } : {}) },
    });
  }

  async addFile(f: Parameters<DossierRepository['addFile']>[0], at: Date): Promise<string> {
    const row = await this.tx.dossierFile.create({ data: { ...f, createdAt: at }, select: { id: true } });
    return row.id;
  }

  async findFile(dossierId: string, fileId: string) {
    return this.tx.dossierFile.findFirst({
      where: { id: fileId, deletedAt: null, document: { dossierId } },
      select: { id: true, storagePath: true, fileName: true, byStudent: true },
    });
  }

  async logFileAccess(fileId: string, actorId: string, at: Date): Promise<void> {
    await this.tx.fileAccessLog.create({ data: { fileId, actorId, createdAt: at } });
  }

  async documentsNeedingFix(dossierId: string): Promise<string[]> {
    const docs = await this.tx.dossierDocument.findMany({
      where: { dossierId, status: 'NEEDS_FIX' },
      include: { documentType: { select: { name: true } } },
      orderBy: { sortOrder: 'asc' },
    });
    return docs.map((d) => d.documentType.name);
  }

  async emailTemplate(key: string) {
    return this.tx.emailTemplate.findUnique({ where: { key }, select: { enabled: true, subject: true, body: true } });
  }
}
