import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Prisma } from '@prisma/client';
import { Locale, Track, UserRole } from '../../../shared/domain/constants/enums';
import { Paginated } from '../../../shared/application/paginated';
import { PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { FavoriteRepository, ProfileRepository, ProfileView, StudentFilter, StudentListItem } from '../application/student.ports';

type ProfileRow = Prisma.ProfileGetPayload<object>;
const toView = (p: ProfileRow): ProfileView => ({
  id: p.id, email: p.email, fullName: p.fullName, phone: p.phone, role: p.role as UserRole, profileType: p.profileType as Track | null,
  preferredLocale: p.preferredLocale as Locale, isLocked: p.isLocked, lastLoginAt: p.lastLoginAt, createdAt: p.createdAt,
});

@Injectable()
export class PrismaProfileRepository implements ProfileRepository {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  async findById(id: string): Promise<ProfileView | null> {
    const p = await this.txHost.tx.profile.findUnique({ where: { id } });
    return p ? toView(p) : null;
  }

  async update(id: string, data: Partial<Pick<ProfileView, 'fullName' | 'phone' | 'profileType' | 'preferredLocale'>>): Promise<void> {
    await this.txHost.tx.profile.update({ where: { id }, data });
  }

  async touchLogin(id: string, at: Date): Promise<void> {
    await this.txHost.tx.profile.update({ where: { id }, data: { lastLoginAt: at } });
  }

  private where(f: Omit<StudentFilter, 'page' | 'pageSize'>): Prisma.ProfileWhereInput {
    const w: Prisma.ProfileWhereInput = { role: 'student' };
    if (f.profileType) w.profileType = f.profileType;
    if (f.isLocked !== undefined) w.isLocked = f.isLocked;
    if (f.from || f.to) w.createdAt = { ...(f.from ? { gte: f.from } : {}), ...(f.to ? { lt: f.to } : {}) };
    if (f.keyword?.trim()) {
      const k = f.keyword.trim();
      w.OR = [{ fullName: { contains: k, mode: 'insensitive' } }, { email: { contains: k, mode: 'insensitive' } }, { phone: { contains: k } }];
    }
    return w;
  }

  private readonly include = { _count: { select: { favoriteSchools: true, leads: true } } } as const;
  private toItem = (p: ProfileRow & { _count: { favoriteSchools: number; leads: number } }): StudentListItem => ({
    ...toView(p), favoriteCount: p._count.favoriteSchools, leadCount: p._count.leads,
  });

  async listStudents(f: StudentFilter): Promise<Paginated<StudentListItem>> {
    const where = this.where(f);
    const [total, rows] = await Promise.all([
      this.txHost.tx.profile.count({ where }),
      this.txHost.tx.profile.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (f.page - 1) * f.pageSize, take: f.pageSize, include: this.include }),
    ]);
    return { total, page: f.page, pageSize: f.pageSize, items: rows.map(this.toItem) };
  }

  async *iterateStudents(f: Omit<StudentFilter, 'page' | 'pageSize'>, max: number): AsyncIterable<StudentListItem> {
    const where = this.where(f);
    for (let skip = 0; skip < max; skip += 500) {
      const rows = await this.txHost.tx.profile.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: Math.min(500, max - skip), include: this.include });
      for (const r of rows) yield this.toItem(r);
      if (rows.length < 500) return;
    }
  }

  async setLocked(id: string, isLocked: boolean): Promise<void> {
    await this.txHost.tx.profile.update({ where: { id }, data: { isLocked } });
  }
}

@Injectable()
export class PrismaFavoriteRepository implements FavoriteRepository {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  async listSchoolIds(userId: string): Promise<string[]> {
    const rows = await this.txHost.tx.favoriteSchool.findMany({
      where: { userId, school: { deletedAt: null, status: 'PUBLISHED' } },
      orderBy: { createdAt: 'desc' },
      select: { schoolId: true },
    });
    return rows.map((r) => r.schoolId);
  }

  async add(userId: string, schoolIds: string[]): Promise<void> {
    await this.txHost.tx.favoriteSchool.createMany({ data: schoolIds.map((schoolId) => ({ userId, schoolId })), skipDuplicates: true });
  }

  async remove(userId: string, schoolId: string): Promise<void> {
    await this.txHost.tx.favoriteSchool.deleteMany({ where: { userId, schoolId } });
  }

  async filterPublished(schoolIds: string[]): Promise<string[]> {
    if (!schoolIds.length) return [];
    const rows = await this.txHost.tx.school.findMany({
      where: { id: { in: schoolIds }, deletedAt: null, status: 'PUBLISHED' },
      select: { id: true },
    });
    const ok = new Set(rows.map((r) => r.id));
    return schoolIds.filter((id) => ok.has(id));
  }
}
