import type { StudyLevel } from '@/shared/constants/enums';
import type { SchoolDetail, SchoolProgram } from './school.types';

/** Tab order is fixed (nko-frontend §6); tabs without data are hidden. */
export const DETAIL_TABS = ['overview', 'programs', 'admission', 'scholar', 'dorm', 'gallery', 'location', 'similar'] as const;
export type DetailTab = (typeof DETAIL_TABS)[number];

export function visibleTabs(s: SchoolDetail): DetailTab[] {
  const has: Record<DetailTab, boolean> = {
    overview: true,
    programs: s.programs.length > 0,
    admission: !!s.admissionRequirements?.trim(),
    scholar: s.scholarships.length > 0,
    dorm: s.hasDormitory || !!s.dormitoryInfo?.trim(),
    gallery: s.media.length > 0,
    location: !!(s.address || s.googleMapsUrl),
    similar: s.similarSchools.length > 0,
  };
  return DETAIL_TABS.filter((t) => has[t]);
}

export const tabCount = (s: SchoolDetail, tab: DetailTab): number | null =>
  tab === 'programs' ? s.programs.length : tab === 'scholar' ? s.scholarships.length : tab === 'gallery' ? s.media.length : null;

export const isDetailTab = (v: string | null): v is DetailTab => !!v && (DETAIL_TABS as readonly string[]).includes(v);

/** Programs segmented by level in the fixed level order; default = first non-language level. */
export function programLevels(programs: SchoolProgram[]): StudyLevel[] {
  const order: StudyLevel[] = ['LANGUAGE', 'COLLEGE', 'BACHELOR', 'MASTER', 'DOCTOR'];
  return order.filter((l) => programs.some((p) => p.level === l));
}
export const defaultProgramLevel = (levels: StudyLevel[]): StudyLevel | undefined => levels.find((l) => l !== 'LANGUAGE') ?? levels[0];

/** Text fields from the CMS are plain text: blank line = paragraph, single lines = bullet items. */
export const paragraphs = (text: string | null): string[] => (text ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
export const lines = (text: string | null): string[] => (text ?? '').split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
