import type { Metadata } from 'next';
import admin from '../../../../../messages/admin/vi.json';

/** Static page titles for CMS routes (server metadata; CMS is Vietnamese only). */
export const ADMIN_TITLES = {
  login: admin.login.title,
  dashboard: admin.dashboard.title,
  schools: admin.schools.title,
  schoolNew: admin.schoolForm.titleNew,
  school: admin.schools.title,
  majors: admin.catalog.majorsTitle,
  regions: admin.catalog.regionsTitle,
  packages: admin.packages.title,
  posts: admin.posts.titleSuper,
  postNew: admin.posts.newT,
  post: admin.posts.editT,
  postCategories: admin.postCats.title,
  leads: admin.leads.title,
  dossiers: admin.dossiers.title,
  dossierStatuses: admin.dossierStatuses.title,
  documentLibrary: admin.documentLibrary.title,
  students: admin.students.title,
  siteSettings: admin.siteSettings.title,
  auditLogs: admin.audit.title,
  admins: admin.admins.title,
  permissions: admin.nav.admins,
} as const;

export const adminMeta = (key: keyof typeof ADMIN_TITLES): Metadata => ({ title: ADMIN_TITLES[key] });
