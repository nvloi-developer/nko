import type { Track } from '@/shared/constants/enums';

/** Public service package (no prices in v1 — MASTER_PROMPT §2.3/2.4). */
export interface ServicePackage {
  id: string;
  code: string;
  track: Track;
  isHighlighted: boolean;
  name: string;
  subtitle: string | null;
  badge: string | null;
  footnote: string | null;
  items: string[];
}
