import { z } from 'zod';
import type { PermissionCode } from '@/shared/constants/permissions';
import type { UserRole } from '@/shared/constants/enums';

export interface AdminAccount {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  isLocked: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  permissions: PermissionCode[];
}
export const ADMIN_ROLES = ['admin', 'super_admin'] as const satisfies readonly UserRole[];
export type AdminRole = (typeof ADMIN_ROLES)[number];

/** Messages are keys under admin.admins.* */
export const createAdminSchema = z.object({
  fullName: z.string().trim().min(2, 'errFullName').max(120, 'errFullName'),
  email: z.string().trim().email('errEmail'),
  phone: z.string().trim().max(30),
  password: z.string().min(8, 'errPassword').max(72, 'errPassword'),
  role: z.enum(ADMIN_ROLES),
});
export type CreateAdminValues = z.infer<typeof createAdminSchema>;
export const editAdminSchema = createAdminSchema.omit({ email: true, password: true });
export type EditAdminValues = z.infer<typeof editAdminSchema>;

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
/** 12-char temporary password with at least one upper, lower and digit (no look-alike characters). */
export function generateTempPassword(rand: (n: number) => Uint32Array = (n) => crypto.getRandomValues(new Uint32Array(n))): string {
  for (;;) {
    const p = 'Nko@' + Array.from(rand(10), (x) => ALPHABET[x % ALPHABET.length]).join('');
    if (/[A-Z]/.test(p.slice(4)) && /[a-z]/.test(p.slice(4)) && /\d/.test(p)) return p;
  }
}

/** Business-rule codes from the API → message keys. */
export const ADMIN_ERROR_KEYS: Record<string, 'ruleSelf' | 'ruleLastSuper' | 'emailTaken'> = {
  CANNOT_CHANGE_SELF: 'ruleSelf',
  LAST_SUPER_ADMIN: 'ruleLastSuper',
  EMAIL_ALREADY_EXISTS: 'emailTaken',
};
