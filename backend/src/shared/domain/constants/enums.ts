// Business enums — values are identical in frontend/src/shared/constants/enums.ts and the DB enums.
export const LOCALES = ['vi', 'ko', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'vi';

export const UserRole = { STUDENT: 'student', ADMIN: 'admin', SUPER_ADMIN: 'super_admin' } as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];
export const ADMIN_ROLES: readonly UserRole[] = [UserRole.ADMIN, UserRole.SUPER_ADMIN];

export const Track = { STUDY_FROM_VN: 'STUDY_FROM_VN', MAJOR_IN_KR: 'MAJOR_IN_KR' } as const;
export type Track = (typeof Track)[keyof typeof Track];

export const StudyLevel = {
  LANGUAGE: 'LANGUAGE',
  COLLEGE: 'COLLEGE',
  BACHELOR: 'BACHELOR',
  MASTER: 'MASTER',
  DOCTOR: 'DOCTOR',
} as const;
export type StudyLevel = (typeof StudyLevel)[keyof typeof StudyLevel];

/** Filter value "Sau ĐH" (postgraduate) = MASTER + DOCTOR. Mapped in the application layer. */
export const LevelFilter = {
  LANGUAGE: 'LANGUAGE',
  COLLEGE: 'COLLEGE',
  BACHELOR: 'BACHELOR',
  POSTGRADUATE: 'POSTGRADUATE',
} as const;
export type LevelFilter = (typeof LevelFilter)[keyof typeof LevelFilter];

export const ProgramType = { LANGUAGE: 'LANGUAGE', MAJOR: 'MAJOR' } as const;
export type ProgramType = (typeof ProgramType)[keyof typeof ProgramType];

export const SchoolTopTier = { TOP1: 'TOP1', TOP2: 'TOP2', TOP3: 'TOP3' } as const;
export type SchoolTopTier = (typeof SchoolTopTier)[keyof typeof SchoolTopTier];

export const SchoolOwnership = { NATIONAL: 'NATIONAL', PUBLIC: 'PUBLIC', PRIVATE: 'PRIVATE' } as const;
export type SchoolOwnership = (typeof SchoolOwnership)[keyof typeof SchoolOwnership];

export const ContentStatus = { DRAFT: 'DRAFT', PUBLISHED: 'PUBLISHED', ARCHIVED: 'ARCHIVED' } as const;
export type ContentStatus = (typeof ContentStatus)[keyof typeof ContentStatus];

export const TuitionPeriod = { PER_TERM: 'PER_TERM', PER_SEMESTER: 'PER_SEMESTER', PER_YEAR: 'PER_YEAR' } as const;
export type TuitionPeriod = (typeof TuitionPeriod)[keyof typeof TuitionPeriod];

export const IntakeMonth = { MARCH: 'MARCH', JUNE: 'JUNE', SEPTEMBER: 'SEPTEMBER', DECEMBER: 'DECEMBER' } as const;
export type IntakeMonth = (typeof IntakeMonth)[keyof typeof IntakeMonth];

export const InstructionLanguage = { KOREAN: 'KOREAN', ENGLISH: 'ENGLISH', KOREAN_ENGLISH: 'KOREAN_ENGLISH' } as const;
export type InstructionLanguage = (typeof InstructionLanguage)[keyof typeof InstructionLanguage];

export const VisaType = { D4: 'D4', D2: 'D2' } as const;
export type VisaType = (typeof VisaType)[keyof typeof VisaType];

export const LeadStatus = { NEW: 'NEW', CONTACTED: 'CONTACTED', CONVERTED: 'CONVERTED', CLOSED: 'CLOSED' } as const;
export type LeadStatus = (typeof LeadStatus)[keyof typeof LeadStatus];

export const LeadSource = {
  HOME_HERO: 'HOME_HERO',
  SERVICE_PACKAGE: 'SERVICE_PACKAGE',
  SCHOOL_DETAIL: 'SCHOOL_DETAIL',
  SCHOOL_COMPARE: 'SCHOOL_COMPARE',
} as const;
export type LeadSource = (typeof LeadSource)[keyof typeof LeadSource];

export const AuditAction = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  RESTORE: 'RESTORE',
  STATUS_CHANGE: 'STATUS_CHANGE',
  EXPORT: 'EXPORT',
  PERMISSION_CHANGE: 'PERMISSION_CHANGE',
  LOGIN: 'LOGIN',
} as const;
export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const AnalyticsEventType = {
  PAGE_VIEW: 'PAGE_VIEW',
  SCHOOL_SEARCH: 'SCHOOL_SEARCH',
  SCHOOL_SEARCH_CLICK: 'SCHOOL_SEARCH_CLICK',
  SCHOOL_VIEW: 'SCHOOL_VIEW',
} as const;
export type AnalyticsEventType = (typeof AnalyticsEventType)[keyof typeof AnalyticsEventType];

export const SchoolSort = {
  RELEVANCE: 'RELEVANCE',
  TOP_TIER: 'TOP_TIER',
  TUITION_ASC: 'TUITION_ASC',
  TUITION_DESC: 'TUITION_DESC',
  TOPIK_ASC: 'TOPIK_ASC',
  TOPIK_DESC: 'TOPIK_DESC',
  NAME_ASC: 'NAME_ASC',
} as const;
export type SchoolSort = (typeof SchoolSort)[keyof typeof SchoolSort];

/** Fixed annual tuition ranges (KRW) for the finder filter — MASTER_PROMPT §2.5. */
export const TUITION_RANGES = {
  UNDER_5M: { min: null, max: 5_000_000 },
  FROM_5M_TO_7M: { min: 5_000_000, max: 7_000_000 },
  FROM_7M_TO_9M: { min: 7_000_000, max: 9_000_000 },
  OVER_9M: { min: 9_000_000, max: null },
} as const;
export type TuitionRange = keyof typeof TUITION_RANGES;

export const TOPIK_LEVELS = [0, 1, 2, 3, 4, 5, 6] as const;

export const enumValues = <T extends Record<string, string>>(e: T): T[keyof T][] =>
  Object.values(e) as T[keyof T][];
