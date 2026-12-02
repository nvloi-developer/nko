import {
  isPermissionCode,
  PERMISSION_MATRIX,
  PermissionCode,
  PermissionResource,
  toPermissionCode,
} from '../../../shared/domain/constants/permissions';
import { ValidationError } from '../../../shared/domain/domain-error';

/**
 * Normalises a grant set: rejects unknown codes and makes create/update/delete/export imply `read`
 * on the same resource (nko-auth §3). Returned in matrix order.
 */
export function normalizePermissionSet(codes: readonly string[]): PermissionCode[] {
  const unknown = codes.filter((c) => !isPermissionCode(c));
  if (unknown.length) throw new ValidationError(`Unknown permissions: ${unknown.join(', ')}`);
  const set = new Set<string>(codes);
  for (const code of codes) {
    const resource = code.split(':')[0] as PermissionResource;
    if (PERMISSION_MATRIX[resource]?.includes('read')) set.add(toPermissionCode(resource, 'read'));
  }
  const ordered: PermissionCode[] = [];
  for (const [resource, actions] of Object.entries(PERMISSION_MATRIX)) {
    for (const action of actions) {
      const code = toPermissionCode(resource as PermissionResource, action);
      if (set.has(code)) ordered.push(code as PermissionCode);
    }
  }
  return ordered;
}
