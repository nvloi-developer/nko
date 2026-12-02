import { PERMISSION_ACTIONS, PERMISSION_MATRIX, permissionCode, type PermissionAction, type PermissionCode, type PermissionResource } from '@/shared/constants/permissions';

export const RESOURCES = Object.keys(PERMISSION_MATRIX) as PermissionResource[];
export const isValidCell = (r: PermissionResource, a: PermissionAction): boolean => (PERMISSION_MATRIX[r] as readonly string[]).includes(a);
export const cellsOf = (r: PermissionResource): PermissionCode[] => (PERMISSION_MATRIX[r] as readonly PermissionAction[]).map((a) => permissionCode(r, a));
export const ALL_CODES: PermissionCode[] = RESOURCES.flatMap(cellsOf);

/**
 * Toggle one cell with the business rules of nko-auth §3:
 * any write/export implies read; removing read removes every action of that resource.
 */
export function toggleCell(current: ReadonlySet<PermissionCode>, r: PermissionResource, a: PermissionAction, on: boolean): Set<PermissionCode> {
  const next = new Set(current);
  if (!isValidCell(r, a)) return next;
  if (on) {
    next.add(permissionCode(r, a));
    if (a !== 'read') next.add(permissionCode(r, 'read'));
  } else if (a === 'read') {
    cellsOf(r).forEach((c) => next.delete(c));
  } else {
    next.delete(permissionCode(r, a));
  }
  return next;
}

export function toggleRow(current: ReadonlySet<PermissionCode>, r: PermissionResource, on: boolean): Set<PermissionCode> {
  const next = new Set(current);
  cellsOf(r).forEach((c) => (on ? next.add(c) : next.delete(c)));
  return next;
}

/** Column toggle across every resource that supports the action (read off clears the whole matrix). */
export function toggleColumn(current: ReadonlySet<PermissionCode>, a: PermissionAction, on: boolean): Set<PermissionCode> {
  return RESOURCES.reduce((acc, r) => (isValidCell(r, a) ? toggleCell(acc, r, a, on) : acc), new Set(current));
}

export const rowState = (s: ReadonlySet<PermissionCode>, r: PermissionResource): boolean => cellsOf(r).every((c) => s.has(c));
export const columnState = (s: ReadonlySet<PermissionCode>, a: PermissionAction): boolean =>
  RESOURCES.filter((r) => isValidCell(r, a)).every((r) => s.has(permissionCode(r, a)));

/** Keep only known codes in catalogue order (what the API accepts). */
export const normalizeCodes = (s: Iterable<string>): PermissionCode[] => {
  const set = new Set(s);
  return ALL_CODES.filter((c) => set.has(c));
};

export { PERMISSION_ACTIONS };
