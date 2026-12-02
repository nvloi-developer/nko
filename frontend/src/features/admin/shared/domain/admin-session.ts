import type { PermissionCode } from '@/shared/constants/permissions';
import type { UserRole } from '@/shared/constants/enums';

/** GET /admin/auth/me (super_admin receives every permission code). */
export interface AdminSession {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  isLocked: boolean;
  isSuperAdmin: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  permissions: PermissionCode[];
}

/** What a screen/button needs: a permission code, or super_admin only. */
export type AccessRequirement = PermissionCode | 'SUPER';

export function canAccess(session: Pick<AdminSession, 'isSuperAdmin' | 'permissions'> | null, req: AccessRequirement | undefined): boolean {
  if (!session) return false;
  if (!req) return true;
  if (session.isSuperAdmin) return true;
  return req !== 'SUPER' && session.permissions.includes(req);
}
