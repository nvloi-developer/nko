// Mirrors backend shared/domain/constants/enums.ts (contract = OpenAPI). Labels live in messages → enums.*
export const TRACKS = ['STUDY_FROM_VN', 'MAJOR_IN_KR'] as const;
export type Track = (typeof TRACKS)[number];

export const STUDY_LEVELS = ['LANGUAGE', 'COLLEGE', 'BACHELOR', 'MASTER', 'DOCTOR'] as const;
export type StudyLevel = (typeof STUDY_LEVELS)[number];

/** Finder level filter: POSTGRADUATE = MASTER + DOCTOR (grouped by the backend). */
export const LEVEL_FILTERS = ['LANGUAGE', 'COLLEGE', 'BACHELOR', 'POSTGRADUATE'] as const;
export type LevelFilter = (typeof LEVEL_FILTERS)[number];

export const PROGRAM_TYPES = ['LANGUAGE', 'MAJOR'] as const;
export type ProgramType = (typeof PROGRAM_TYPES)[number];

export const TOP_TIERS = ['TOP1', 'TOP2', 'TOP3'] as const;
export type TopTier = (typeof TOP_TIERS)[number];

export const OWNERSHIPS = ['NATIONAL', 'PUBLIC', 'PRIVATE'] as const;
export type Ownership = (typeof OWNERSHIPS)[number];

export const CONTENT_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const TUITION_PERIODS = ['PER_TERM', 'PER_SEMESTER', 'PER_YEAR'] as const;
export type TuitionPeriod = (typeof TUITION_PERIODS)[number];

export const INTAKE_MONTHS = ['MARCH', 'JUNE', 'SEPTEMBER', 'DECEMBER'] as const;
export type IntakeMonth = (typeof INTAKE_MONTHS)[number];

export const INSTRUCTION_LANGUAGES = ['KOREAN', 'ENGLISH', 'KOREAN_ENGLISH'] as const;
export type InstructionLanguage = (typeof INSTRUCTION_LANGUAGES)[number];

export const VISA_TYPES = ['D4', 'D2'] as const;
export type VisaType = (typeof VISA_TYPES)[number];

export const LEAD_STATUSES = ['NEW', 'CONTACTING', 'CONSULTED', 'CONSIDERING', 'NURTURE', 'LOST', 'CONVERTED'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
/** Statuses staff pick on the Leads screen (CONVERTED is set by "Tạo hồ sơ" only). */
export const MANUAL_LEAD_STATUSES = ['NEW', 'CONTACTING', 'CONSULTED', 'CONSIDERING', 'NURTURE', 'LOST'] as const satisfies readonly LeadStatus[];

export const LEAD_SOURCES = ['HOME_HERO', 'SERVICE_PACKAGE', 'SCHOOL_DETAIL', 'SCHOOL_COMPARE', 'BLOG_POST', 'HOTLINE', 'WALK_IN', 'REFERRAL', 'FACEBOOK', 'ZALO', 'OTHER'] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];
/** Website form sources (shown together as "Website"); the rest are typed in by staff. */
export const WEB_LEAD_SOURCES = ['HOME_HERO', 'SERVICE_PACKAGE', 'SCHOOL_DETAIL', 'SCHOOL_COMPARE', 'BLOG_POST'] as const satisfies readonly LeadSource[];
export const MANUAL_LEAD_SOURCES = ['HOTLINE', 'WALK_IN', 'REFERRAL', 'FACEBOOK', 'ZALO', 'OTHER'] as const satisfies readonly LeadSource[];
export const isWebSource = (s: LeadSource) => (WEB_LEAD_SOURCES as readonly LeadSource[]).includes(s);

export const LEAD_ACTIVITY_TYPES = ['CREATED', 'CALL', 'ZALO', 'MEETING', 'EMAIL', 'NOTE', 'STATUS_CHANGE', 'ASSIGN', 'CONVERTED'] as const;
export type LeadActivityType = (typeof LEAD_ACTIVITY_TYPES)[number];
export const MANUAL_LEAD_ACTIVITY_TYPES = ['CALL', 'ZALO', 'MEETING', 'EMAIL', 'NOTE'] as const satisfies readonly LeadActivityType[];

export const DOSSIER_PHASES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
export type DossierPhase = (typeof DOSSIER_PHASES)[number];
export const DOSSIER_STATUS_KINDS = ['NORMAL', 'SUCCESS_END', 'FAIL_END'] as const;
export type DossierStatusKind = (typeof DOSSIER_STATUS_KINDS)[number];
export const DOSSIER_EVENT_TYPES = ['CREATED', 'STATUS_CHANGE', 'CALL', 'EMAIL', 'NOTE', 'FLAG', 'WITHDRAWN', 'REASSIGNED', 'RELINKED', 'DOCUMENT', 'EDITED'] as const;
export type DossierEventType = (typeof DOSSIER_EVENT_TYPES)[number];
export const DOCUMENT_REQUIREMENTS = ['REQUIRED', 'OPTIONAL'] as const;
export type DocumentRequirement = (typeof DOCUMENT_REQUIREMENTS)[number];
export const DOSSIER_DOCUMENT_STATUSES = ['MISSING', 'SUBMITTED', 'NEEDS_FIX', 'APPROVED'] as const;
export type DossierDocumentStatus = (typeof DOSSIER_DOCUMENT_STATUSES)[number];
export const DOSSIER_FLAGS = ['NEED_MORE', 'ON_HOLD'] as const;
export type DossierFlag = (typeof DOSSIER_FLAGS)[number];

export const SCHOOL_SORTS = ['RELEVANCE', 'TOP_TIER', 'TUITION_ASC', 'TUITION_DESC', 'TOPIK_ASC', 'TOPIK_DESC', 'NAME_ASC'] as const;
export type SchoolSort = (typeof SCHOOL_SORTS)[number];
export const DEFAULT_SORT: SchoolSort = 'RELEVANCE';

export const TOPIK_LEVELS = [0, 1, 2, 3, 4, 5, 6] as const;

export const USER_ROLES = ['student', 'admin', 'super_admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const AUDIT_ACTIONS = ['CREATE', 'UPDATE', 'DELETE', 'RESTORE', 'STATUS_CHANGE', 'EXPORT', 'PERMISSION_CHANGE', 'LOGIN'] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const ANALYTICS_EVENT_TYPES = ['PAGE_VIEW', 'SCHOOL_SEARCH', 'SCHOOL_SEARCH_CLICK', 'SCHOOL_VIEW', 'POST_VIEW'] as const;
export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];

/* Cẩm nang — mirrors backend enums.ts */
export const POST_STATUSES = ['DRAFT', 'IN_REVIEW', 'RETURNED', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED'] as const;
export type PostStatus = (typeof POST_STATUSES)[number];
export const POST_REVISION_STATUSES = ['DRAFT', 'IN_REVIEW', 'RETURNED', 'SCHEDULED'] as const;
export type PostRevisionStatus = (typeof POST_REVISION_STATUSES)[number];
/** Journey stages 1..6 (hard-coded for the demo; names in messages `posts.stages.N`). */
export const POST_STAGES = [1, 2, 3, 4, 5, 6] as const;
export type PostStage = (typeof POST_STAGES)[number];
