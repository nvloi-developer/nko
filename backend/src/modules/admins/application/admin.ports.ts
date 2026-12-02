import { UserRole } from '../../../shared/domain/constants/enums';
import { PermissionCode } from '../../../shared/domain/constants/permissions';

export const ADMIN_REPOSITORY = Symbol('ADMIN_REPOSITORY');

export interface AdminView {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  isLocked: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  permissions: PermissionCode[];
}

export interface AdminRepository {
  list(): Promise<AdminView[]>;
  findById(id: string): Promise<AdminView | null>;
  findByEmail(email: string): Promise<AdminView | null>;
  countActiveSuperAdmins(): Promise<number>;
  /** Upserts the profile (the auth trigger may already have created it as student). */
  saveProfile(input: { id: string; email: string; fullName: string; phone?: string | null; role: UserRole; isLocked?: boolean }): Promise<void>;
  replacePermissions(userId: string, codes: PermissionCode[], grantedBy: string): Promise<void>;
  touchLogin(id: string, at: Date): Promise<void>;
}
