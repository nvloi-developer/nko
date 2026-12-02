import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Actor } from '../../../shared/domain/actor';
import { AuditAction, UserRole } from '../../../shared/domain/constants/enums';
import { PERMISSION_MATRIX, PermissionCode } from '../../../shared/domain/constants/permissions';
import { ConflictError, NotFoundError } from '../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { AUTH_ADMIN_GATEWAY, AuthAdminGateway } from '../../../shared/application/ports/auth-admin.port';
import { ACTOR_RESOLVER, ActorResolver } from '../../../shared/application/ports/identity.port';
import { CLOCK, Clock } from '../../../shared/application/ports/clock.port';
import { normalizePermissionSet } from '../../permissions/domain/permission-set';
import { assertAdminChangeAllowed, assertPasswordPolicy } from '../domain/admin-rules';
import { ADMIN_REPOSITORY, AdminRepository, AdminView } from './admin.ports';

export interface CreateAdminInput {
  email: string;
  fullName: string;
  phone?: string | null;
  password: string;
  role: UserRole;
  permissions: string[];
}

/** /admin/auth/me — profile + effective permissions to build the CMS menu. */
@Injectable()
export class GetAdminSessionUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY) private readonly admins: AdminRepository,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  @Transactional()
  async execute(actor: Actor, isLoginEvent: boolean) {
    const me = await this.admins.findById(actor.id);
    if (!me) throw new NotFoundError('admin', actor.id);
    if (isLoginEvent) {
      await this.admins.touchLogin(actor.id, this.clock.now());
      await this.audit.record({ actor, action: AuditAction.LOGIN, resource: 'auth', resourceId: actor.id, summary: `Đăng nhập CMS: ${actor.email}` });
    }
    const permissions = actor.isSuperAdmin
      ? (Object.entries(PERMISSION_MATRIX).flatMap(([r, acts]) => acts.map((a) => `${r}:${a}`)) as PermissionCode[])
      : me.permissions;
    return { ...me, permissions, isSuperAdmin: actor.isSuperAdmin };
  }
}

@Injectable()
export class ManageAdminsUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY) private readonly admins: AdminRepository,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(AUTH_ADMIN_GATEWAY) private readonly authAdmin: AuthAdminGateway,
    @Inject(ACTOR_RESOLVER) private readonly actorCache: ActorResolver,
  ) {}

  list(): Promise<AdminView[]> {
    return this.admins.list();
  }

  async get(id: string): Promise<AdminView> {
    const a = await this.admins.findById(id);
    if (!a || a.role === 'student') throw new NotFoundError('admin', id);
    return a;
  }

  /** Auth user first (outside the transaction), then profile + grants + audit atomically; compensate on failure. */
  async create(input: CreateAdminInput, actor: Actor): Promise<string> {
    assertPasswordPolicy(input.password);
    const email = input.email.trim().toLowerCase();
    const permissions = input.role === 'super_admin' ? [] : normalizePermissionSet(input.permissions);
    if (await this.admins.findByEmail(email)) throw new ConflictError('EMAIL_ALREADY_EXISTS', 'Email already registered');
    const { id } = await this.authAdmin.createUser({ email, password: input.password, fullName: input.fullName.trim() });
    try {
      await this.persistCreate(id, { ...input, email }, permissions, actor);
    } catch (error) {
      await this.authAdmin.deleteUser(id).catch(() => undefined);
      throw error;
    }
    return id;
  }

  @Transactional()
  private async persistCreate(id: string, input: CreateAdminInput, permissions: PermissionCode[], actor: Actor): Promise<void> {
    await this.admins.saveProfile({ id, email: input.email, fullName: input.fullName.trim(), phone: input.phone ?? null, role: input.role, isLocked: false });
    await this.admins.replacePermissions(id, permissions, actor.id);
    await this.audit.record({
      actor, action: AuditAction.CREATE, resource: 'admin', resourceId: id, summary: `Tạo quản trị viên ${input.email}`,
      after: { email: input.email, fullName: input.fullName, role: input.role, permissions },
    });
  }

  @Transactional()
  async update(id: string, input: { fullName: string; phone?: string | null; role: UserRole; isLocked: boolean }, actor: Actor): Promise<void> {
    const target = await this.get(id);
    assertAdminChangeAllowed(actor.id, target, input, await this.admins.countActiveSuperAdmins());
    await this.admins.saveProfile({ id, email: target.email, fullName: input.fullName.trim(), phone: input.phone ?? null, role: input.role, isLocked: input.isLocked });
    if (input.role === 'super_admin') await this.admins.replacePermissions(id, [], actor.id);
    await this.audit.record({
      actor, action: AuditAction.UPDATE, resource: 'admin', resourceId: id, summary: `Sửa quản trị viên ${target.email}`,
      before: { fullName: target.fullName, phone: target.phone, role: target.role, isLocked: target.isLocked },
      after: { fullName: input.fullName, phone: input.phone ?? null, role: input.role, isLocked: input.isLocked },
    });
    this.actorCache.invalidate(id);
  }

  async setLocked(id: string, isLocked: boolean, actor: Actor): Promise<void> {
    const t = await this.get(id);
    await this.update(id, { fullName: t.fullName, phone: t.phone, role: t.role, isLocked }, actor);
  }

  async resetPassword(id: string, password: string, actor: Actor): Promise<void> {
    assertPasswordPolicy(password);
    const target = await this.get(id);
    await this.authAdmin.updatePassword(id, password);
    await this.recordReset(target, actor);
  }

  @Transactional()
  private async recordReset(target: AdminView, actor: Actor): Promise<void> {
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'admin', resourceId: target.id, summary: `Đặt mật khẩu tạm cho ${target.email}` });
  }

  /** Replace the full grant set (matrix screen). Effective on the next request (cache invalidated). */
  @Transactional()
  async setPermissions(id: string, codes: string[], actor: Actor): Promise<PermissionCode[]> {
    const target = await this.get(id);
    if (target.role === 'super_admin') throw new ConflictError('SUPER_ADMIN_HAS_ALL', 'Super admins already have every permission');
    const next = normalizePermissionSet(codes);
    await this.admins.replacePermissions(id, next, actor.id);
    await this.audit.record({
      actor, action: AuditAction.PERMISSION_CHANGE, resource: 'permission', resourceId: id, summary: `Đổi quyền của ${target.email}`,
      before: { permissions: target.permissions }, after: { permissions: next },
    });
    this.actorCache.invalidate(id);
    return next;
  }
}
