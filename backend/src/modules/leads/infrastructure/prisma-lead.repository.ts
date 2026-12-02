import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Prisma } from '@prisma/client';
import { LeadSource, LeadStatus, Locale } from '../../../shared/domain/constants/enums';
import { Paginated } from '../../../shared/application/paginated';
import { PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { LeadContact, LeadDetail, LeadFilter, LeadListItem, LeadRepository, NewInterest } from '../application/lead.ports';

const viName = { where: { locale: 'vi' as const }, select: { name: true } };
const interestInclude = {
  servicePackage: { select: { translations: viName } },
  school: { select: { slug: true, translations: viName } },
} satisfies Prisma.LeadInterestInclude;

type InterestRow = Prisma.LeadInterestGetPayload<{ include: typeof interestInclude }>;
const mapInterest = (i: InterestRow) => ({
  id: i.id,
  source: i.source as LeadSource,
  locale: i.locale as Locale,
  packageName: i.servicePackage?.translations[0]?.name ?? null,
  schoolName: i.school?.translations[0]?.name ?? null,
  schoolSlug: i.school?.slug ?? null,
  createdAt: i.createdAt,
});

const listInclude = {
  interests: { orderBy: { createdAt: 'desc' as const }, take: 1, include: interestInclude },
  _count: { select: { interests: true } },
} satisfies Prisma.LeadInclude;
type ListRow = Prisma.LeadGetPayload<{ include: typeof listInclude }>;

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

  async mergeContact(id: string, c: LeadContact, consentedAt: Date, userId: string | null, at: Date): Promise<void> {
    // keep status + internal note; refresh contact data from the latest submit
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

  async findInvalidTargets(servicePackageId: string | null, schoolIds: string[]): Promise<string[]> {
    const invalid: string[] = [];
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

  private where(f: Omit<LeadFilter, 'page' | 'pageSize'>): Prisma.LeadWhereInput {
    const w: Prisma.LeadWhereInput = {};
    if (f.status) w.status = f.status;
    if (f.track) w.track = f.track;
    if (f.source) w.source = f.source;
    if (f.from || f.to) w.createdAt = { ...(f.from ? { gte: f.from } : {}), ...(f.to ? { lt: f.to } : {}) };
    if (f.keyword?.trim()) {
      const k = f.keyword.trim();
      w.OR = [{ fullName: { contains: k, mode: 'insensitive' } }, { phone: { contains: k } }, { phoneNormalized: { contains: k.replace(/\D/g, '') || k } }];
    }
    return w;
  }

  private toListItem(l: ListRow): LeadListItem {
    const latest = l.interests[0];
    return {
      id: l.id, fullName: l.fullName, phone: l.phone, track: l.track, studyLevel: l.studyLevel, visaType: l.visaType,
      source: l.source, status: l.status, interestCount: l._count.interests, createdAt: l.createdAt, lastInterestAt: l.lastInterestAt,
      latestInterest: latest ? { source: latest.source, packageName: mapInterest(latest).packageName, schoolName: mapInterest(latest).schoolName, createdAt: latest.createdAt } : null,
    };
  }

  async list(f: LeadFilter): Promise<Paginated<LeadListItem>> {
    const where = this.where(f);
    const [total, rows] = await Promise.all([
      this.tx.lead.count({ where }),
      this.tx.lead.findMany({ where, orderBy: { lastInterestAt: 'desc' }, skip: (f.page - 1) * f.pageSize, take: f.pageSize, include: listInclude }),
    ]);
    return { total, page: f.page, pageSize: f.pageSize, items: rows.map((r) => this.toListItem(r)) };
  }

  async *iterate(f: Omit<LeadFilter, 'page' | 'pageSize'>, max: number): AsyncIterable<LeadListItem> {
    const where = this.where(f);
    const batch = 500;
    for (let skip = 0; skip < max; skip += batch) {
      const rows = await this.tx.lead.findMany({ where, orderBy: { lastInterestAt: 'desc' }, skip, take: Math.min(batch, max - skip), include: listInclude });
      for (const r of rows) yield this.toListItem(r);
      if (rows.length < batch) return;
    }
  }

  async findById(id: string): Promise<LeadDetail | null> {
    const l = await this.tx.lead.findUnique({
      where: { id },
      include: { interests: { orderBy: { createdAt: 'desc' }, include: interestInclude }, _count: { select: { interests: true } } },
    });
    if (!l) return null;
    const base = this.toListItem({ ...l, interests: l.interests.slice(0, 1) });
    return {
      ...base, locale: l.locale as Locale, internalNote: l.internalNote, consentedAt: l.consentedAt, userId: l.userId, updatedAt: l.updatedAt,
      interests: l.interests.map(mapInterest),
    };
  }

  async updateStatus(id: string, from: LeadStatus, to: LeadStatus): Promise<boolean> {
    const r = await this.tx.lead.updateMany({ where: { id, status: from }, data: { status: to } });
    return r.count === 1;
  }

  async updateNote(id: string, note: string | null): Promise<void> {
    await this.tx.lead.update({ where: { id }, data: { internalNote: note } });
  }
}
