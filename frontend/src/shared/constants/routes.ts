import type { Track } from './enums';

/** Every website / CMS path lives here (slugs stay Vietnamese in all 3 locales — nko-i18n §2). */
export const ROUTES = {
  home: '/',
  packages: (track: Track) => `/goi-dich-vu/${TRACK_SLUG[track]}`,
  schools: '/truong-nganh',
  school: (slug: string) => `/truong-nganh/${slug}`,
  compare: '/so-sanh-truong',
  favorites: '/truong-yeu-thich',
  account: '/tai-khoan',
  accountDossiers: '/tai-khoan?tab=ho-so',
  login: '/dang-nhap',
  register: '/dang-ky',
  onboarding: '/dang-ky/chon-loai-ho-so',
  privacy: '/chinh-sach-bao-mat',
  about: '/ve-chung-toi',
  posts: '/cam-nang',
  postsStage: (stage: number) => `/cam-nang?chang=${stage}`,
  post: (slug: string, fromStage?: number | null) => `/cam-nang/${slug}${fromStage ? `?tu=${fromStage}` : ''}`,
  accountSaved: '/tai-khoan?tab=da-luu',
  authCallback: '/auth/callback',
} as const;

export const TRACK_SLUG: Record<Track, string> = { STUDY_FROM_VN: 'du-hoc-tu-vn', MAJOR_IN_KR: 'len-chuyen-nganh' };
export const trackFromSlug = (slug: string): Track | null =>
  (Object.entries(TRACK_SLUG).find(([, s]) => s === slug)?.[0] as Track | undefined) ?? null;

export const ADMIN_ROUTES = {
  login: '/admin/login',
  dashboard: '/admin',
  schools: '/admin/schools',
  schoolNew: '/admin/schools/new',
  school: (id: string) => `/admin/schools/${id}`,
  majors: '/admin/majors',
  regions: '/admin/regions',
  packages: '/admin/service-packages',
  leads: '/admin/leads',
  dossiers: '/admin/dossiers',
  dossier: (id: string) => `/admin/dossiers/${id}`,
  dossierStatuses: '/admin/dossier-statuses',
  posts: '/admin/posts',
  postNew: '/admin/posts/new',
  post: (id: string) => `/admin/posts/${id}`,
  postCategories: '/admin/post-categories',
  documentLibrary: '/admin/document-library',
  students: '/admin/students',
  auditLogs: '/admin/audit-logs',
  siteSettings: '/admin/site-settings',
  admins: '/admin/admins',
  adminPermissions: (id: string) => `/admin/admins/${id}/permissions`,
} as const;
