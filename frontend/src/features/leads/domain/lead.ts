import { z } from 'zod';
import { isValidPhone, normalizePhone, PHONE_PATTERN } from '@/shared/lib/phone';
import { STUDY_LEVELS, TRACKS, VISA_TYPES, type LeadSource, type StudyLevel, type Track, type VisaType } from '@/shared/constants/enums';

/** Visa is auto-filled from the study level (user can still change it) — MASTER_PROMPT §2.2. */
export const deriveVisaType = (level: StudyLevel): VisaType => (level === 'LANGUAGE' ? 'D4' : 'D2');

/** 0xxxxxxxxx, +84…, +82… (spaces/dots/dashes allowed while typing). Same rule as the backend. */
export { normalizePhone, PHONE_PATTERN };

/** Messages are i18n keys under leadForm.* */
export const leadFormSchema = z.object({
  fullName: z.string().trim().min(2, 'errName').max(120, 'errName'),
  phone: z.string().trim().refine(isValidPhone, 'errPhone'),
  track: z.enum(TRACKS),
  studyLevel: z.enum(STUDY_LEVELS),
  visaType: z.enum(VISA_TYPES),
  consent: z.boolean().refine((v) => v, 'errConsent'),
});
export type LeadFormValues = z.infer<typeof leadFormSchema>;

export interface LeadContext {
  source: LeadSource;
  track?: Track;
  servicePackage?: { id: string; name: string; track: Track };
  schools?: { id: string; name: string }[];
  /** Cẩm nang article the reader asked from (source BLOG_POST). */
  post?: { id: string; title: string; author?: string };
}

export interface SubmitLeadInput extends Omit<LeadFormValues, 'consent'> {
  consent: true;
  source: LeadSource;
  servicePackageId?: string;
  schoolIds?: string[];
  postId?: string;
}

export interface SubmitLeadResult {
  merged: boolean;
}

/** Remembered contact (v0.6 a): stored only after a consented, successful submit. */
export interface SavedContact {
  name: string;
  phone: string;
}
