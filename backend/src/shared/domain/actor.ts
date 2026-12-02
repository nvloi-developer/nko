import { ADMIN_ROLES, UserRole } from './constants/enums';
import { PermissionCode } from './constants/permissions';

/** The authenticated user performing an action. Shared by guards and use cases. */
export class Actor {
  constructor(
    readonly id: string,
    readonly email: string,
    readonly role: UserRole,
    readonly permissions: ReadonlySet<PermissionCode>,
    readonly ipAddress?: string,
    readonly userAgent?: string,
  ) {}

  get isSuperAdmin(): boolean {
    return this.role === UserRole.SUPER_ADMIN;
  }

  get isAdmin(): boolean {
    return ADMIN_ROLES.includes(this.role);
  }

  can(code: PermissionCode): boolean {
    return this.isSuperAdmin || this.permissions.has(code);
  }
}
