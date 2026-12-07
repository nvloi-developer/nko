// Mirrors backend shared/domain/constants/permissions.ts. "Admins/Permissions" screens are super_admin only.
export const PERMISSION_MATRIX = {
  dashboard: ['read'],
  school: ['read', 'create', 'update', 'delete'],
  major: ['read', 'create', 'update', 'delete'],
  region: ['read', 'create', 'update', 'delete'],
  service_package: ['read', 'create', 'update', 'delete'],
  post: ['read', 'create', 'update', 'delete'],
  lead: ['read', 'create', 'update', 'export'],
  dossier: ['read', 'create', 'update', 'export'],
  student: ['read', 'update', 'export'],
  audit_log: ['read'],
  setting: ['read', 'update'],
} as const;
export type PermissionResource = keyof typeof PERMISSION_MATRIX;
export const PERMISSION_ACTIONS = ['read', 'create', 'update', 'delete', 'export'] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];
export type PermissionCode = `${PermissionResource}:${PermissionAction}`;
export const permissionCode = (r: PermissionResource, a: PermissionAction): PermissionCode => `${r}:${a}`;
