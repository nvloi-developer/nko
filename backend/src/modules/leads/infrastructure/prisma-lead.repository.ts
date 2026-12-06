import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Prisma } from '@prisma/client';
import { LeadActivityType, LeadSource, LeadStatus, Locale, WEB_LEAD_SOURCES } from '../../../shared/domain/constants/enums';
import { LEAD_NEW_FLAG_HOURS } from '../../../shared/domain/constants/limits';
import { Paginated } from '../../../shared/application/paginated';
import { PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { leadFlags, OPEN_LEAD_STATUSES } from '../domain/lead';
import {
  LEAD_TABS, LeadContact, LeadDetail, LeadFilter, LeadListItem, LeadRepository, LeadSummary, LeadTab, ManualLeadInput, NewInterest,
} from '../application/lead.ports';

const viName = { where: { locale: 'vi' as const }, select: { name: true } };
const person = { select: { id: true, fullName: true } } as const;
const interestInclude = {
  servicePackage: { select: { translations: viName } },
  school: { select: { slug: true, translations: viName } },
  post: { select: { slug: true, translations: { where: { locale: 'vi' as const }, select: { title: true } } } },
} satisfies Prisma.LeadInterestInclude;

type InterestRow = Prisma.LeadInterestGetPayload<{ include: typeof interestInclude }>;
const mapInterest = (i: InterestRow) => ({
  id: i.id,
  source: i.source as LeadSource,
  locale: i.locale as Locale,
  packageName: i.servicePackage?.translations[0]?.name ?? null,
  schoolName: i.school?.translations[0]?.name ?? null,
  schoolSlug: i.school?.slug ?? null,
  postTitle: i.post?.translations[0]?.title ?? null,
  postSlug: i.post?.slug ?? null,
  createdAt: i.createdAt,
});

const listInclude = {
  interests: { orderBy: { createdAt: 'desc' as const }, take: 1, include: interestInclude },
  assignee: person,
  _count: { select: { interests: true } },
} satisfies Prisma.LeadInclude;
type ListRow = Prisma.LeadGetPayload<{ include: typeof listInclude }>;

type BaseFilter = Omit<LeadFilter, 'page' | 'pageSize'>;

@Injectable()
export class PrismaLeadRepository implements LeadRepository {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  private get tx() {
    return this.txHost.tx;
  }

  async lockPhone(phoneNormalized: string): Promise<void> {
    await this.tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${phoneNormalized}))`;
  }

  async findLatestByPhone(phoneNormalized: string) {
    return this.tx.lead.findFirst({
      where: { phoneNormalized },
      orderBy: { lastInterestAt: 'desc' },
      select: { id: true, status: true, lastInterestAt: true },
    });
  }

  async create(c: LeadContact, source: LeadSource, consentedAt: Date, userId: string | null, at: Date): Promise<string> {
    const row = await this.tx.lead.create({
      data: { ...c, source, consentedAt, userId, lastInterestAt: at, createdAt: at },
      select: { id: true },
    });
    return row.id;
  }

  async createManual(i: ManualLeadInput, at: Date): Promise<string> {
    const row = await this.tx.lead.create({
      data: {
        ...i.contact, email: i.email, source: i.source, internalNote: i.note, assigneeId: i.assigneeId,
        createdById: i.createdById, consentedAt: null, lastInterestAt: at, createdAt: at,
      },
      select: { id: true },
    });
    return row.id;
  }

  async mergeContact(id: string, c: LeadContact, consentedAt: Date, userId: string | null, at: Date): Promise<void> {
    // keep status, assignee + internal note; refresh contact data from the latest submit
    await this.tx.lead.update({
      where: { id },
      data: {
        fullName: c.fullName, phone: c.phone, track: c.track, studyLevel: c.studyLevel, visaType: c.visaType, locale: c.locale,
        consentedAt, lastInterestAt: at, ...(userId ? { userId } : {}),
      },
    });
  }

  async addInterests(leadId: string, interests: NewInterest[], at: Date): Promise<void> {
    await this.tx.leadInterest.createMany({ data: interests.map((i) => ({ ...i, leadId, createdAt: at })) });
  }

  async findInvalidTargets(servicePackageId: string | null, schoolIds: string[], postId?: string | null): Promise<string[]> {
    const invalid: string[] = [];
    if (postId) {
      const p = await this.tx.post.findFirst({ where: { id: postId, deletedAt: null, status: 'PUBLISHED' }, select: { id: true } });
      if (!p) invalid.push(postId);
    }
    if (servicePackageId) {
      const p = await this.tx.servicePackage.findFirst({ where: { id: servicePackageId, deletedAt: null, isPublished: true }, select: { id: true } });
      if (!p) invalid.push(servicePackageId);
    }
    if (schoolIds.length) {
      const found = await this.tx.school.findMany({ where: { id: { in: schoolIds }, deletedAt: null, status: 'PUBLISHED' }, select: { id: true } });
      const ok = new Set(found.map((s) => s.id));
      invalid.push(...schoolIds.filter((id) => !ok.has(id)));
    }
    return invalid;
  }

  private tabWhere(tab: LeadTab, f: BaseFilter): Prisma.LeadWhereInput {
    const open = { in: [...OPEN_LEAD_STATUSES] };
    switch (tab) {
      case 'today':
        return { status: open, nextContactAt: f.today };
      case 'late':
        return {
          OR: [
            { status: 'NEW', createdAt: { lt: new Date(f.now.getTime() - LEAD_NEW_FLAG_HOURS * 3600_000) } },
            { status: open, nextContactAt: { lt: f.today } },
          ],
        };
      case 'unassigned':
        return { assigneeId: null };
      default:
        return f.status === 'LOST' ? {} : { status: { not: 'LOST' } };
    }
  }

  /** Converted leads never show here: they live on as dossiers. */
  private where(f: BaseFilter, withTab = true): Prisma.LeadWhereInput {
    const and: Prisma.LeadWhereInput[] = [{ status: { not: 'CONVERTED' } }];
    if (f.scopeAssigneeId) and.push({ assigneeId: f.scopeAssigneeId });
    if (withTab) and.push(this.tabWhere(f.tab ?? 'all', f));
    if (f.status) and.push({ status: f.status });
    if (f.track) and.push({ track: f.track });
    if (f.source === 'WEBSITE') and.push({ source: { in: [...WEB_LEAD_SOURCES] } });
    else if (f.source) and.push({ source: f.source });
    if (f.assigneeId === 'none') and.push({ assigneeId: null });
    else if (f.assigneeId) and.push({ assigneeId: f.assigneeId });
    if (f.from || f.to) and.push({ createdAt: { ...(f.from ? { gte: f.from } : {}), ...(f.to ? { lt: f.to } : {}) } });
    if (f.keyword?.trim()) {
      const k = f.keyword.trim();
      const digits = k.replace(/\D/g, '');
      and.push({
        OR: [
          { fullName: { contains: k, mode: 'insensitive' } },
          { phone: { contains: k } },
          { email: { contains: k, mode: 'insensitive' } },
          ...(digits.length >= 3 ? [{ phoneNormalized: { contains: digits.replace(/^0/, '') } }] : []),
        ],
      });
    }
    return { AND: and };
  }

  private toListItem(l: ListRow, f: { now: Date; today: Date }): LeadListItem {
    const latest = l.interests[0];
    return {
      id: l.id, fullName: l.fullName, phone: l.phone, email: l.email, track: l.track, studyLevel: l.studyLevel, visaType: l.visaType,
      source: l.source, status: l.status, lostReason: l.lostReason, assignee: l.assignee, nextContactAt: l.nextContactAt,
      flags: leadFlags(l, f.now, f.today), interestCount: l._count.interests, createdAt: l.createdAt, lastInterestAt: l.lastInterestAt,
      latestInterest: latest ? { source: latest.source, packageName: mapInterest(latest).packageName, schoolName: mapInterest(latest).schoolName, createdAt: latest.createdAt } : null,
    };
  }

  async list(f: LeadFilter): Promise<Paginated<LeadListItem>> {
    const where = this.where(f);
    const [total, rows] = await Promise.all([
      this.tx.lead.count({ where }),
      this.tx.lead.findMany({ where, orderBy: [{ lastInterestAt: 'desc' }, { id: 'asc' }], skip: (f.page - 1) * f.pageSize, take: f.pageSize, include: listInclude }),
    ]);
    return { total, page: f.page, pageSize: f.pageSize, items: rows.map((r) => this.toListItem(r, f)) };
  }

  async summary(f: Omit<LeadFilter, 'page' | 'pageSize' | 'status'>): Promise<LeadSummary> {
    const scopeOnly: BaseFilter = { now: f.now, today: f.today, scopeAssigneeId: f.scopeAssigneeId };
    const tabs = {} as Record<LeadTab, number>;
    for (const t of LEAD_TABS) tabs[t] = await this.tx.lead.count({ where: this.where({ ...scopeOnly, tab: t }) });
    // status chips: counts inside the current tab + other filters; "all" tab also counts LOST
    const tab = f.tab ?? 'all';
    const base = this.where({ ...f, tab, status: undefined }, tab !== 'all');
    const groups = await this.tx.lead.groupBy({ by: ['status'], where: base, _count: { _all: true } });
    const statuses: Partial<Record<LeadStatus, number>> = {};
    for (const g of groups) statuses[g.status] = g._count._all;
    return { tabs, statuses };
  }

  async *iterate(f: BaseFilter, max: number): AsyncIterable<LeadListItem> {
    const where = this.where(f);
    const batch = 500;
    for (let skip = 0; skip < max; skip += batch) {
      const rows = await this.tx.lead.findMany({ where, orderBy: [{ lastInterestAt: 'desc' }, { id: 'asc' }], skip, take: Math.min(batch, max - skip), include: listInclude });
      for (const r of rows) yield this.toListItem(r, f);
      if (rows.length < batch) return;
    }
  }

  async findById(id: string, now: Date, today: Date): Promise<LeadDetail | null> {
    const l = await this.tx.lead.findUnique({
      where: { id },
      include: {
        interests: { orderBy: { createdAt: 'desc' }, include: interestInclude },
        assignee: person,
        createdBy: person,
        activities: { orderBy: { createdAt: 'desc' }, include: { actor: person } },
        dossiers: { orderBy: { createdAt: 'asc' }, take: 1, select: { id: true, code: true } },
        _count: { select: { interests: true } },
      },
    });
    if (!l) return null;
    const base = this.toListItem({ ...l, interests: l.interests.slice(0, 1) }, { now, today });
    return {
      ...base, locale: l.locale as Locale, internalNote: l.internalNote, consentedAt: l.consentedAt, userId: l.userId,
      hasAccount: !!l.userId, createdBy: l.createdBy, convertedAt: l.convertedAt, dossier: l.dossiers[0] ?? null, updatedAt: l.updatedAt,
      interests: l.interests.map(mapInterest),
      activities: l.activities.map((a) => ({
        id: a.id.toString(), type: a.type, fromStatus: a.fromStatus, toStatus: a.toStatus, note: a.note, actor: a.actor, createdAt: a.createdAt,
      })),
    };
  }

  async updateStatus(id: string, from: LeadStatus, data: { status: LeadStatus; nextContactAt?: Date | null; lostReason: string | null }): Promise<boolean> {
    const r = await this.tx.lead.updateMany({ where: { id, status: from }, data });
    return r.count === 1;
  }

  async updateNote(id: string, note: string | null): Promise<void> {
    await this.tx.lead.update({ where: { id }, data: { internalNote: note } });
  }

  async updateAssignee(id: string, assigneeId: string | null): Promise<void> {
    await this.tx.lead.update({ where: { id }, data: { assigneeId } });
  }

  async updateNextContact(id: string, at: Date | null): Promise<void> {
    await this.tx.lead.update({ where: { id }, data: { nextContactAt: at } });
  }

  async addActivity(
    leadId: string,
    a: { actorId: string | null; type: LeadActivityType; fromStatus?: LeadStatus; toStatus?: LeadStatus; note?: string | null },
    at: Date,
  ): Promise<void> {
    await this.tx.leadActivity.create({ data: { leadId, actorId: a.actorId, type: a.type, fromStatus: a.fromStatus, toStatus: a.toStatus, note: a.note ?? null, createdAt: at } });
  }

  async isStaff(profileId: string): Promise<boolean> {
    const p = await this.tx.profile.findFirst({ where: { id: profileId, role: { in: ['admin', 'super_admin'] }, isLocked: false }, select: { id: true } });
    return !!p;
  }
}
