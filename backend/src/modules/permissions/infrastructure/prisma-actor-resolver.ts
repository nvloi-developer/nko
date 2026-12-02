import { Injectable } from '@nestjs/common';
import { Actor } from '../../../shared/domain/actor';
import { AccountLockedError } from '../../../shared/domain/domain-error';
import { PERMISSION_CACHE_TTL_MS } from '../../../shared/domain/constants/limits';
import { isPermissionCode, PermissionCode } from '../../../shared/domain/constants/permissions';
import { UserRole } from '../../../shared/domain/constants/enums';
import { ActorResolver, RequestMeta, VerifiedToken } from '../../../shared/application/ports/identity.port';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';

interface CachedProfile {
  email: string;
  role: UserRole;
  isLocked: boolean;
  permissions: ReadonlySet<PermissionCode>;
  expiresAt: number;
}

/**
 * Reads role/lock/permissions from the DB with a ≤30s in-process cache (backend runs one pm2 instance).
 * `invalidate()` is called right after a super admin changes grants → effective on the next request.
 */
@Injectable()
export class PrismaActorResolver implements ActorResolver {
  private readonly cache = new Map<string, CachedProfile>();

  constructor(private readonly prisma: PrismaService) {}

  async resolve(token: VerifiedToken, meta: RequestMeta): Promise<Actor | null> {
    const profile = await this.load(token.userId);
    if (!profile) return null;
    if (profile.isLocked) throw new AccountLockedError();
    return new Actor(token.userId, profile.email, profile.role, profile.permissions, meta.ipAddress, meta.userAgent);
  }

  invalidate(userId: string): void {
    this.cache.delete(userId);
  }

  private async load(userId: string): Promise<CachedProfile | null> {
    const hit = this.cache.get(userId);
    if (hit && hit.expiresAt > Date.now()) return hit;
    const row = await this.prisma.profile.findUnique({
      where: { id: userId },
      select: { email: true, role: true, isLocked: true, permissions: { select: { permissionCode: true } } },
    });
    if (!row) return null;
    const entry: CachedProfile = {
      email: row.email,
      role: row.role as UserRole,
      isLocked: row.isLocked,
      permissions: new Set(row.permissions.map((p) => p.permissionCode).filter(isPermissionCode)),
      expiresAt: Date.now() + PERMISSION_CACHE_TTL_MS,
    };
    this.cache.set(userId, entry);
    return entry;
  }
}
