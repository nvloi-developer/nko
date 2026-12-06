import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Prisma } from '@prisma/client';
import { Track } from '../../../shared/domain/constants/enums';
import { PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { OPEN_LEAD_STATUSES } from '../../leads/domain/lead';
import { StatusDef } from '../domain/status-flow';
import {
  DocumentTypeRow, EmailTemplateRow, LibraryStore, RequirementRule, StatusConfigStore, StatusWrite, StudentDossierStore, StudentDossierView, TeamStore,
} from '../application/config.ports';

abstract class TxStore {
  constructor(@InjectTransactionHost() protected readonly txHost: PrismaTxHost) {}
  protected get tx() {
    return this.txHost.tx;
  }
}

@Injectable()
export class PrismaStatusConfigStore extends TxStore implements StatusConfigStore {
  all(): Promise<StatusDef[]> {
    return this.tx.dossierStatus.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async usage(): Promise<Map<string, number>> {
    const rows = await this.tx.dossier.groupBy({ by: ['statusId'], _count: { _all: true } });
    return new Map(rows.map((r) => [r.statusId, r._count._all]));
  }

  find(id: string): Promise<StatusDef | null> {
    return this.tx.dossierStatus.findUnique({ where: { id } });
  }

  async insertBeforeEnds(data: Parameters<StatusConfigStore['insertBeforeEnds']>[0]): Promise<string> {
    const firstEnd = await this.tx.dossierStatus.findFirst({ where: { kind: { not: 'NORMAL' } }, orderBy: { sortOrder: 'asc' } });
    let sortOrder: number;
    if (firstEnd) {
      sortOrder = firstEnd.sortOrder;
      await this.tx.dossierStatus.updateMany({ where: { sortOrder: { gte: firstEnd.sortOrder } }, data: { sortOrder: { increment: 1 } } });
    } else {
      const max = await this.tx.dossierStatus.aggregate({ _max: { sortOrder: true } });
      sortOrder = (max._max.sortOrder ?? 0) + 10;
    }
    const row = await this.tx.dossierStatus.create({ data: { ...data, sortOrder }, select: { id: true } });
    return row.id;
  }

  async update(id: string, data: StatusWrite): Promise<void> {
    await this.tx.dossierStatus.update({ where: { id }, data });
  }

  async setOrder(ids: string[]): Promise<void> {
    for (const [i, id] of ids.entries()) await this.tx.dossierStatus.update({ where: { id }, data: { sortOrder: (i + 1) * 10 } });
  }

  countOpenInTrack(statusId: string, track: Track): Promise<number> {
    return this.tx.dossier.count({ where: { statusId, track, closedAt: null } });
  }

  async everUsed(statusId: string): Promise<number> {
    const [current, history] = await Promise.all([
      this.tx.dossier.count({ where: { statusId } }),
      this.tx.dossierEvent.count({ where: { OR: [{ fromStatusId: statusId }, { toStatusId: statusId }] } }),
    ]);
    return current + history;
  }

  async delete(id: string): Promise<void> {
    await this.tx.dossierStatus.delete({ where: { id } });
  }

  async postExists(id: string): Promise<boolean> {
    return (await this.tx.post.count({ where: { id, deletedAt: null } })) > 0;
  }

  templates(): Promise<EmailTemplateRow[]> {
    return this.tx.emailTemplate.findMany({ orderBy: { key: 'asc' }, select: { key: true, name: true, enabled: true, subject: true, body: true } });
  }

  findTemplate(key: string): Promise<EmailTemplateRow | null> {
    return this.tx.emailTemplate.findUnique({ where: { key }, select: { key: true, name: true, enabled: true, subject: true, body: true } });
  }

  async updateTemplate(key: string, data: Partial<Pick<EmailTemplateRow, 'enabled' | 'subject' | 'body'>>): Promise<void> {
    await this.tx.emailTemplate.update({ where: { key }, data });
  }
}

const typeInclude = { _count: { select: { requirements: true, documents: true } } } satisfies Prisma.DocumentTypeInclude;
type TypeRow = Prisma.DocumentTypeGetPayload<{ include: typeof typeInclude }>;
const toType = ({ _count, createdAt: _c, updatedAt: _u, ...t }: TypeRow): DocumentTypeRow => ({ ...t, usedInSets: _count.requirements, usedInDossiers: _count.documents });

@Injectable()
export class PrismaLibraryStore extends TxStore implements LibraryStore {
  async listTypes(includeInactive: boolean): Promise<DocumentTypeRow[]> {
    const rows = await this.tx.documentType.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: typeInclude,
    });
    return rows.map(toType);
  }

  async findType(id: string): Promise<DocumentTypeRow | null> {
    const t = await this.tx.documentType.findUnique({ where: { id }, include: typeInclude });
    return t ? toType(t) : null;
  }

  async createType(name: string, guide: string | null): Promise<string> {
    const max = await this.tx.documentType.aggregate({ _max: { sortOrder: true } });
    const row = await this.tx.documentType.create({ data: { name, guide, sortOrder: (max._max.sortOrder ?? 0) + 1 }, select: { id: true } });
    return row.id;
  }

  async updateType(id: string, data: Parameters<LibraryStore['updateType']>[1]): Promise<void> {
    await this.tx.documentType.update({ where: { id }, data });
  }

  countTypes(ids: string[]): Promise<number> {
    return this.tx.documentType.count({ where: { id: { in: ids } } });
  }

  matrix(): Promise<RequirementRule[]> {
    return this.tx.documentRequirementRule.findMany({ orderBy: [{ track: 'asc' }, { studyLevel: 'asc' }] });
  }

  async replaceMatrix(rules: RequirementRule[]): Promise<void> {
    await this.tx.documentRequirementRule.deleteMany({});
    if (rules.length) await this.tx.documentRequirementRule.createMany({ data: rules });
  }
}

@Injectable()
export class PrismaTeamStore extends TxStore implements TeamStore {
  staff() {
    return this.tx.profile.findMany({
      where: { role: { in: ['admin', 'super_admin'] }, isLocked: false },
      select: { id: true, fullName: true, email: true, role: true },
      orderBy: { fullName: 'asc' },
    });
  }

  async schools() {
    const rows = await this.tx.school.findMany({
      where: { deletedAt: null },
      select: { id: true, translations: { where: { locale: 'vi' }, select: { name: true } } },
    });
    return rows.map((s) => ({ id: s.id, name: s.translations[0]?.name ?? '' })).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }

  async isActiveStaff(id: string): Promise<boolean> {
    return !!(await this.tx.profile.findFirst({ where: { id, role: { in: ['admin', 'super_admin'] }, isLocked: false }, select: { id: true } }));
  }

  async openWork(assigneeId: string) {
    const [leads, dossiers] = await Promise.all([
      this.tx.lead.findMany({ where: { assigneeId, status: { in: [...OPEN_LEAD_STATUSES] } }, select: { id: true } }),
      this.tx.dossier.findMany({ where: { assigneeId, closedAt: null }, select: { id: true } }),
    ]);
    return { leadIds: leads.map((l) => l.id), dossierIds: dossiers.map((d) => d.id) };
  }

  async moveWork(work: { leadIds: string[]; dossierIds: string[] }, fromId: string, toId: string, actorId: string, at: Date): Promise<void> {
    if (work.leadIds.length) {
      await this.tx.lead.updateMany({ where: { id: { in: work.leadIds } }, data: { assigneeId: toId } });
      await this.tx.leadActivity.createMany({ data: work.leadIds.map((leadId) => ({ leadId, actorId, type: 'ASSIGN' as const, note: toId, createdAt: at })) });
    }
    if (work.dossierIds.length) {
      await this.tx.dossier.updateMany({ where: { id: { in: work.dossierIds } }, data: { assigneeId: toId, version: { increment: 1 } } });
      await this.tx.dossierEvent.createMany({
        data: work.dossierIds.map((dossierId) => ({ dossierId, actorId, type: 'REASSIGNED' as const, meta: { from: fromId, to: toId, handover: true }, createdAt: at })),
      });
    }
  }
}

@Injectable()
export class PrismaStudentDossierStore extends TxStore implements StudentDossierStore {
  async autoLink(studentId: string, email: string, at: Date): Promise<number> {
    const unlinked = await this.tx.dossier.findMany({ where: { studentId: null, email: { equals: email, mode: 'insensitive' } }, select: { id: true } });
    if (!unlinked.length) return 0;
    await this.tx.dossier.updateMany({ where: { id: { in: unlinked.map((d) => d.id) } }, data: { studentId } });
    await this.tx.dossierEvent.createMany({
      data: unlinked.map((d) => ({ dossierId: d.id, actorId: studentId, byStudent: true, type: 'EDITED' as const, isInternal: true, meta: { linkedStudent: studentId, auto: true }, createdAt: at })),
    });
    return unlinked.length;
  }

  async list(studentId: string) {
    const rows = await this.tx.dossier.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, code: true, track: true, studyLevel: true, closedAt: true, withdrawnAt: true, createdAt: true, status: { select: { name: true } } },
    });
    return rows.map(({ status, ...r }) => ({ ...r, statusName: status.name }));
  }

  own(id: string, studentId: string) {
    return this.tx.dossier.findFirst({ where: { id, studentId }, select: { id: true, closedAt: true, uploadConsentedAt: true } });
  }

  async view(id: string): Promise<StudentDossierView> {
    const d = await this.tx.dossier.findUniqueOrThrow({
      where: { id },
      include: {
        school: { select: { translations: { where: { locale: 'vi' }, select: { name: true } } } },
        assignee: { select: { fullName: true, phone: true } },
        documents: {
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          include: {
            documentType: { select: { id: true, name: true, guide: true, formFilePath: true } },
            files: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, select: { id: true, fileName: true, createdAt: true, byStudent: true } },
          },
        },
        events: { where: { undoneAt: null }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] },
        status: {
          select: {
            guidePost: {
              select: { slug: true, status: true, deletedAt: true, publishedAt: true, translations: { select: { locale: true, title: true } } },
            },
          },
        },
      },
    });
    const gp = d.status.guidePost;
    const guidePost = gp && gp.status === 'PUBLISHED' && !gp.deletedAt
      ? { slug: gp.slug, titles: Object.fromEntries(gp.translations.map((t) => [t.locale, t.title])) }
      : null;
    return {
      id: d.id, code: d.code, track: d.track, studyLevel: d.studyLevel, statusId: d.statusId, schoolName: d.school?.translations[0]?.name ?? null,
      major: d.major, intakeYear: d.intakeYear, intakeMonth: d.intakeMonth, needMore: d.needMore, onHold: d.onHold, closedAt: d.closedAt,
      withdrawnAt: d.withdrawnAt, uploadConsentedAt: d.uploadConsentedAt, consultant: d.assignee, guidePost,
      events: d.events.map((e) => ({ id: e.id.toString(), type: e.type, fromStatusId: e.fromStatusId, toStatusId: e.toStatusId, note: e.note, isInternal: e.isInternal, meta: e.meta, createdAt: e.createdAt })),
      documents: d.documents.map((doc) => ({
        id: doc.id, documentTypeId: doc.documentType.id, name: doc.documentType.name, guide: doc.documentType.guide, hasForm: !!doc.documentType.formFilePath,
        requirement: doc.requirement, status: doc.status, feedback: doc.feedback, files: doc.files,
      })),
    };
  }

  async setConsent(id: string, at: Date): Promise<void> {
    await this.tx.dossier.update({ where: { id }, data: { uploadConsentedAt: at } });
  }

  async bumpVersion(id: string): Promise<void> {
    await this.tx.dossier.update({ where: { id }, data: { version: { increment: 1 } } });
  }

  async formOf(dossierId: string, documentId: string) {
    const doc = await this.tx.dossierDocument.findFirst({ where: { id: documentId, dossierId }, select: { documentType: { select: { formFilePath: true, formFileName: true } } } });
    return doc?.documentType.formFilePath ? { path: doc.documentType.formFilePath, fileName: doc.documentType.formFileName } : null;
  }
}
