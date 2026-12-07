// Single source of permissions (seeded into `permissions`). Mirrored in frontend/src/shared/constants/permissions.ts.
// Dossier status config, document library and the sales dashboard are super_admin only, like the screens below.
// Lead/dossier visibility: an admin only ever sees rows assigned to them, whatever they are granted.
// Posts: an admin only sees their own posts; approve / schedule / return / pin are super_admin only.
// "Admins" and "Permissions" screens are NOT here: they are tied to super_admin and can never be granted.
export const PERMISSION_RESOURCES = {
  DASHBOARD: 'dashboard',
  SCHOOL: 'school',
  MAJOR: 'major',
  REGION: 'region',
  SERVICE_PACKAGE: 'service_package',
  POST: 'post',
  LEAD: 'lead',
  DOSSIER: 'dossier',
  STUDENT: 'student',
  AUDIT_LOG: 'audit_log',
  SETTING: 'setting',
} as const;
export type PermissionResource = (typeof PERMISSION_RESOURCES)[keyof typeof PERMISSION_RESOURCES];

export const PERMISSION_ACTIONS = {
  READ: 'read',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  EXPORT: 'export',
} as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[keyof typeof PERMISSION_ACTIONS];

const CRUD = ['read', 'create', 'update', 'delete'] as const;

/** resource → valid actions (renders the matrix and seeds the catalog). Order = display order. */
export const PERMISSION_MATRIX: Readonly<Record<PermissionResource, readonly PermissionAction[]>> = {
  dashboard: ['read'],
  school: CRUD,
  major: CRUD,
  region: CRUD,
  service_package: CRUD,
  post: CRUD,
  lead: ['read', 'create', 'update', 'export'],
  dossier: ['read', 'create', 'update', 'export'],
  student: ['read', 'update', 'export'],
  audit_log: ['read'],
  setting: ['read', 'update'],
};

export const PERMISSIONS = {
  DASHBOARD_READ: 'dashboard:read',
  SCHOOL_READ: 'school:read',
  SCHOOL_CREATE: 'school:create',
  SCHOOL_UPDATE: 'school:update',
  SCHOOL_DELETE: 'school:delete',
  MAJOR_READ: 'major:read',
  MAJOR_CREATE: 'major:create',
  MAJOR_UPDATE: 'major:update',
  MAJOR_DELETE: 'major:delete',
  REGION_READ: 'region:read',
  REGION_CREATE: 'region:create',
  REGION_UPDATE: 'region:update',
  REGION_DELETE: 'region:delete',
  SERVICE_PACKAGE_READ: 'service_package:read',
  SERVICE_PACKAGE_CREATE: 'service_package:create',
  SERVICE_PACKAGE_UPDATE: 'service_package:update',
  SERVICE_PACKAGE_DELETE: 'service_package:delete',
  POST_READ: 'post:read',
  POST_CREATE: 'post:create',
  POST_UPDATE: 'post:update',
  POST_DELETE: 'post:delete',
  LEAD_READ: 'lead:read',
  LEAD_CREATE: 'lead:create',
  LEAD_UPDATE: 'lead:update',
  LEAD_EXPORT: 'lead:export',
  DOSSIER_READ: 'dossier:read',
  DOSSIER_CREATE: 'dossier:create',
  DOSSIER_UPDATE: 'dossier:update',
  DOSSIER_EXPORT: 'dossier:export',
  STUDENT_READ: 'student:read',
  STUDENT_UPDATE: 'student:update',
  STUDENT_EXPORT: 'student:export',
  AUDIT_LOG_READ: 'audit_log:read',
  SETTING_READ: 'setting:read',
  SETTING_UPDATE: 'setting:update',
} as const;
export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const toPermissionCode = (resource: PermissionResource, action: PermissionAction): string =>
  `${resource}:${action}`;

/** All codes in matrix order. */
export const ALL_PERMISSION_CODES: readonly PermissionCode[] = (
  Object.entries(PERMISSION_MATRIX) as [PermissionResource, readonly PermissionAction[]][]
).flatMap(([resource, actions]) => actions.map((a) => toPermissionCode(resource, a) as PermissionCode));

export const isPermissionCode = (code: string): code is PermissionCode =>
  (ALL_PERMISSION_CODES as readonly string[]).includes(code);

/** Default grants for the demo admin account (docs/HUONG_DAN_SU_DUNG.md §2). */
export const DEMO_ADMIN_PERMISSIONS: readonly PermissionCode[] = [
  PERMISSIONS.DASHBOARD_READ,
  PERMISSIONS.SCHOOL_READ, PERMISSIONS.SCHOOL_CREATE, PERMISSIONS.SCHOOL_UPDATE, PERMISSIONS.SCHOOL_DELETE,
  PERMISSIONS.MAJOR_READ, PERMISSIONS.MAJOR_CREATE, PERMISSIONS.MAJOR_UPDATE, PERMISSIONS.MAJOR_DELETE,
  PERMISSIONS.REGION_READ, PERMISSIONS.REGION_CREATE, PERMISSIONS.REGION_UPDATE, PERMISSIONS.REGION_DELETE,
  PERMISSIONS.SERVICE_PACKAGE_READ, PERMISSIONS.SERVICE_PACKAGE_CREATE, PERMISSIONS.SERVICE_PACKAGE_UPDATE, PERMISSIONS.SERVICE_PACKAGE_DELETE,
  PERMISSIONS.POST_READ, PERMISSIONS.POST_CREATE, PERMISSIONS.POST_UPDATE, PERMISSIONS.POST_DELETE,
  PERMISSIONS.LEAD_READ, PERMISSIONS.LEAD_CREATE, PERMISSIONS.LEAD_UPDATE, PERMISSIONS.LEAD_EXPORT,
  PERMISSIONS.DOSSIER_READ, PERMISSIONS.DOSSIER_CREATE, PERMISSIONS.DOSSIER_UPDATE, PERMISSIONS.DOSSIER_EXPORT,
  PERMISSIONS.STUDENT_READ, PERMISSIONS.STUDENT_EXPORT,
];
