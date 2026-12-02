import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { UserRole } from '../../../shared/domain/constants/enums';
import { isPermissionCode, PermissionCode, ALL_PERMISSION_CODES } from '../../../shared/domain/constants/permissions';
import { PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { AdminRepository, AdminView } from '../application/admin.ports';

const include = { permissions: { select: { permissionCode: true } } } as const;
const order = (codes: string[]): PermissionCode[] => ALL_PERMISSION_CODES.filter((c) => codes.includes(c));

@Injectable()
export class PrismaAdminRepository implements AdminRepository {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  private toView(p: {
    id: string; email: string; fullName: string; phone: string | null; role: string; isLocked: boolean; lastLoginAt: Date | null; createdAt: Date;
    permissions: { permissionCode: string }[];
  }): AdminView {
    return {
      id: p.id, email: p.email, fullName: p.fullName, phone: p.phone, role: p.role as UserRole, isLocked: p.isLocked,
      lastLoginAt: p.lastLoginAt, createdAt: p.createdAt, permissions: order(p.permissions.map((x) => x.permissionCode).filter(isPermissionCode)),
    };
  }

  async list(): Promise<AdminView[]> {
    const rows = await this.txHost.tx.profile.findMany({
      where: { role: { in: ['admin', 'super_admin'] } }, orderBy: [{ role: 'desc' }, { createdAt: 'asc' }], include,
    });
    return rows.map((r) => this.toView(r));
  }

  async findById(id: string): Promise<AdminView | null> {
    const r = await this.txHost.tx.profile.findUnique({ where: { id }, include });
    return r ? this.toView(r) : null;
  }

  async findByEmail(email: string): Promise<AdminView | null> {
    const r = await this.txHost.tx.profile.findUnique({ where: { email }, include });
    return r ? this.toView(r) : null;
  }

  countActiveSuperAdmins(): Promise<number> {
    return this.txHost.tx.profile.count({ where: { role: 'super_admin', isLocked: false } });
  }

  async saveProfile(i: { id: string; email: string; fullName: string; phone?: string | null; role: UserRole; isLocked?: boolean }): Promise<void> {
    const data = { email: i.email, fullName: i.fullName, phone: i.phone ?? null, role: i.role, ...(i.isLocked !== undefined ? { isLocked: i.isLocked } : {}) };
    await this.txHost.tx.profile.upsert({ where: { id: i.id }, create: { id: i.id, ...data }, update: data });
  }

  async replacePermissions(userId: string, codes: PermissionCode[], grantedBy: string): Promise<void> {
    await this.txHost.tx.userPermission.deleteMany({ where: { userId } });
    if (codes.length) {
      await this.txHost.tx.userPermission.createMany({ data: codes.map((permissionCode) => ({ userId, permissionCode, grantedBy })) });
    }
  }

  async touchLogin(id: string, at: Date): Promise<void> {
    await this.txHost.tx.profile.update({ where: { id }, data: { lastLoginAt: at } });
  }
}
