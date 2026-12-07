import { ADMIN_ROUTES } from '@/shared/constants/routes';
import type { AccessRequirement, AdminSession } from './admin-session';
import { canAccess } from './admin-session';

/** Icon keys are mapped to lucide components in ui/nav-icons.tsx (domain stays framework-free). */
export type AdminNavIcon = 'chart' | 'school' | 'book' | 'pin' | 'box' | 'inbox' | 'folder' | 'users' | 'sliders' | 'files' | 'history' | 'shield' | 'news' | 'tag' | 'settings';

export interface AdminNavItem {
  key: 'dashboard' | 'schools' | 'posts' | 'postCategories' | 'majors' | 'regions' | 'packages' | 'leads' | 'dossiers' | 'students' | 'dossierStatuses' | 'documentLibrary' | 'siteSettings' | 'auditLogs' | 'admins';
  href: string;
  icon: AdminNavIcon;
  access: AccessRequirement;
  /** Extra path prefixes that keep this item highlighted (edit pages, permissions). */
  match?: string[];
}

export interface AdminNavGroup {
  key: 'groupOverview' | 'groupContent' | 'groupBusiness' | 'groupDossierConfig' | 'groupSystem';
  items: AdminNavItem[];
}

/** Single source for the CMS menu and route guards (nko-cms-admin §2). */
export const ADMIN_NAV: AdminNavGroup[] = [
  { key: 'groupOverview', items: [{ key: 'dashboard', href: ADMIN_ROUTES.dashboard, icon: 'chart', access: 'dashboard:read' }] },
  {
    key: 'groupContent',
    items: [
      { key: 'schools', href: ADMIN_ROUTES.schools, icon: 'school', access: 'school:read' },
      { key: 'majors', href: ADMIN_ROUTES.majors, icon: 'book', access: 'major:read' },
      { key: 'regions', href: ADMIN_ROUTES.regions, icon: 'pin', access: 'region:read' },
      { key: 'packages', href: ADMIN_ROUTES.packages, icon: 'box', access: 'service_package:read' },
      { key: 'posts', href: ADMIN_ROUTES.posts, icon: 'news', access: 'post:read' },
      { key: 'postCategories', href: ADMIN_ROUTES.postCategories, icon: 'tag', access: 'SUPER' },
    ],
  },
  {
    key: 'groupBusiness',
    items: [
      { key: 'leads', href: ADMIN_ROUTES.leads, icon: 'inbox', access: 'lead:read' },
      { key: 'dossiers', href: ADMIN_ROUTES.dossiers, icon: 'folder', access: 'dossier:read' },
      { key: 'students', href: ADMIN_ROUTES.students, icon: 'users', access: 'student:read' },
    ],
  },
  {
    key: 'groupDossierConfig',
    items: [
      { key: 'dossierStatuses', href: ADMIN_ROUTES.dossierStatuses, icon: 'sliders', access: 'SUPER' },
      { key: 'documentLibrary', href: ADMIN_ROUTES.documentLibrary, icon: 'files', access: 'SUPER' },
    ],
  },
  {
    key: 'groupSystem',
    items: [
      { key: 'siteSettings', href: ADMIN_ROUTES.siteSettings, icon: 'settings', access: 'setting:read' },
      { key: 'auditLogs', href: ADMIN_ROUTES.auditLogs, icon: 'history', access: 'audit_log:read' },
      { key: 'admins', href: ADMIN_ROUTES.admins, icon: 'shield', access: 'SUPER' },
    ],
  },
];

export const visibleNav = (s: AdminSession | null): AdminNavGroup[] =>
  ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => canAccess(s, i.access)) })).filter((g) => g.items.length > 0);

export const firstAllowedHref = (s: AdminSession | null): string | null => visibleNav(s)[0]?.items[0]?.href ?? null;

/** Active menu item for a pathname (dashboard only matches exactly). */
export function isNavActive(item: AdminNavItem, pathname: string): boolean {
  if (item.href === ADMIN_ROUTES.dashboard) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
