import { Actor } from './actor';
import { NotFoundError, PermissionDeniedError } from './domain-error';

/**
 * Leads and dossiers: super_admin sees everything; an admin (consultant) only sees rows assigned to them,
 * whatever permissions they hold. Returns the assignee filter to apply, or undefined for "no filter".
 */
export function assigneeScope(actor: Actor): string | undefined {
  return actor.isSuperAdmin ? undefined : actor.id;
}

/** Hides rows outside the actor's scope as "not found" so ids cannot be probed. */
export function assertInScope(actor: Actor, assigneeId: string | null, resource: string, id: string): void {
  if (!actor.isSuperAdmin && assigneeId !== actor.id) throw new NotFoundError(resource, id);
}

export function assertSuperAdmin(actor: Actor): void {
  if (!actor.isSuperAdmin) throw new PermissionDeniedError('Only super_admin can do this');
}
