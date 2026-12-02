import { UserRole } from '../../../shared/domain/constants/enums';
import { DomainError, ValidationError } from '../../../shared/domain/domain-error';
import { PASSWORD_MIN_LENGTH } from '../../../shared/domain/constants/limits';

export class AdminRuleError extends DomainError {
  constructor(code: string, message: string) {
    super(code, 'UNPROCESSABLE', message);
  }
}

export interface AdminState {
  id: string;
  role: UserRole;
  isLocked: boolean;
}

/** nko-auth §3: never lock/demote yourself; always keep ≥ 1 active super admin. */
export function assertAdminChangeAllowed(
  actorId: string,
  target: AdminState,
  next: { role: UserRole; isLocked: boolean },
  activeSuperAdminCount: number,
): void {
  const demoting = target.role === 'super_admin' && next.role !== 'super_admin';
  const locking = !target.isLocked && next.isLocked;
  if (target.id === actorId && (demoting || locking)) {
    throw new AdminRuleError('CANNOT_CHANGE_SELF', 'You cannot lock or demote your own account');
  }
  const losesActiveSuper = target.role === 'super_admin' && !target.isLocked && (demoting || locking);
  if (losesActiveSuper && activeSuperAdminCount <= 1) {
    throw new AdminRuleError('LAST_SUPER_ADMIN', 'At least one active super admin is required');
  }
}

/** Temporary passwords: ≥ 8 chars with letters and digits (same rule as student sign-up). */
export function assertPasswordPolicy(password: string): void {
  if (password.length < PASSWORD_MIN_LENGTH || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new ValidationError(`Password needs ≥ ${PASSWORD_MIN_LENGTH} characters with letters and digits`, { field: 'password' });
  }
}
