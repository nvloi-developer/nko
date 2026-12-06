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

export const LeadStatus = {
  NEW: 'NEW',
  CONTACTING: 'CONTACTING',
  CONSULTED: 'CONSULTED',
  CONSIDERING: 'CONSIDERING',
  NURTURE: 'NURTURE',
  LOST: 'LOST',
  /** Set by "Tạo hồ sơ" only. Converted leads leave the Leads screen but stay for metrics. */
  CONVERTED: 'CONVERTED',
} as const;
export type LeadStatus = (typeof LeadStatus)[keyof typeof LeadStatus];

export const LeadSource = {
  HOME_HERO: 'HOME_HERO',
  SERVICE_PACKAGE: 'SERVICE_PACKAGE',
  SCHOOL_DETAIL: 'SCHOOL_DETAIL',
  SCHOOL_COMPARE: 'SCHOOL_COMPARE',
  HOTLINE: 'HOTLINE',
  WALK_IN: 'WALK_IN',
  REFERRAL: 'REFERRAL',
  FACEBOOK: 'FACEBOOK',
  ZALO: 'ZALO',
  OTHER: 'OTHER',
  BLOG_POST: 'BLOG_POST',
} as const;
export type LeadSource = (typeof LeadSource)[keyof typeof LeadSource];
/** Sources of the website forms (shown as "Website"); the rest are typed in by staff. */
export const WEB_LEAD_SOURCES: readonly LeadSource[] = ['HOME_HERO', 'SERVICE_PACKAGE', 'SCHOOL_DETAIL', 'SCHOOL_COMPARE', 'BLOG_POST'];
export const MANUAL_LEAD_SOURCES: readonly LeadSource[] = ['HOTLINE', 'WALK_IN', 'REFERRAL', 'FACEBOOK', 'ZALO', 'OTHER'];

export const LeadActivityType = {
  CREATED: 'CREATED',
  CALL: 'CALL',
  ZALO: 'ZALO',
  MEETING: 'MEETING',
  EMAIL: 'EMAIL',
  NOTE: 'NOTE',
  STATUS_CHANGE: 'STATUS_CHANGE',
  ASSIGN: 'ASSIGN',
  CONVERTED: 'CONVERTED',
} as const;
export type LeadActivityType = (typeof LeadActivityType)[keyof typeof LeadActivityType];
/** Contact log entries staff can add by hand. The others are written by the system. */
export const MANUAL_LEAD_ACTIVITY_TYPES: readonly LeadActivityType[] = ['CALL', 'ZALO', 'MEETING', 'EMAIL', 'NOTE'];

export const DossierPhase = { A: 'A', B: 'B', C: 'C', D: 'D', E: 'E', F: 'F', G: 'G' } as const;
export type DossierPhase = (typeof DossierPhase)[keyof typeof DossierPhase];

export const DossierStatusKind = { NORMAL: 'NORMAL', SUCCESS_END: 'SUCCESS_END', FAIL_END: 'FAIL_END' } as const;
export type DossierStatusKind = (typeof DossierStatusKind)[keyof typeof DossierStatusKind];

export const DossierEventType = {
  CREATED: 'CREATED',
  STATUS_CHANGE: 'STATUS_CHANGE',
  CALL: 'CALL',
  EMAIL: 'EMAIL',
  NOTE: 'NOTE',
  FLAG: 'FLAG',
  WITHDRAWN: 'WITHDRAWN',
  REASSIGNED: 'REASSIGNED',
  RELINKED: 'RELINKED',
  DOCUMENT: 'DOCUMENT',
  EDITED: 'EDITED',
} as const;
export type DossierEventType = (typeof DossierEventType)[keyof typeof DossierEventType];

export const DocumentRequirement = { REQUIRED: 'REQUIRED', OPTIONAL: 'OPTIONAL' } as const;
export type DocumentRequirement = (typeof DocumentRequirement)[keyof typeof DocumentRequirement];

export const DossierDocumentStatus = { MISSING: 'MISSING', SUBMITTED: 'SUBMITTED', APPROVED: 'APPROVED', NEEDS_FIX: 'NEEDS_FIX' } as const;
export type DossierDocumentStatus = (typeof DossierDocumentStatus)[keyof typeof DossierDocumentStatus];

export const DossierFlag = { NEED_MORE: 'NEED_MORE', ON_HOLD: 'ON_HOLD' } as const;
export type DossierFlag = (typeof DossierFlag)[keyof typeof DossierFlag];

/** Email templates that are not tied to a status. */
export const EmailTemplateKey = { NEED_MORE: 'NEED_MORE', WITHDRAWN: 'WITHDRAWN' } as const;
export type EmailTemplateKey = (typeof EmailTemplateKey)[keyof typeof EmailTemplateKey];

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
  POST_VIEW: 'POST_VIEW',
} as const;
export type AnalyticsEventType = (typeof AnalyticsEventType)[keyof typeof AnalyticsEventType];

export const PostStatus = {
  DRAFT: 'DRAFT',
  IN_REVIEW: 'IN_REVIEW',
  RETURNED: 'RETURNED',
  SCHEDULED: 'SCHEDULED',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type PostStatus = (typeof PostStatus)[keyof typeof PostStatus];

export const PostRevisionStatus = { DRAFT: 'DRAFT', IN_REVIEW: 'IN_REVIEW', RETURNED: 'RETURNED', SCHEDULED: 'SCHEDULED' } as const;
export type PostRevisionStatus = (typeof PostRevisionStatus)[keyof typeof PostRevisionStatus];

/** Cẩm nang journey stages, hard-coded for the demo (names live in the frontend message files). */
export const POST_STAGES = [1, 2, 3, 4, 5, 6] as const;
export type PostStage = (typeof POST_STAGES)[number];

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
