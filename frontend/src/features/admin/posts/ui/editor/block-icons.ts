import { Award, BadgeDollarSign, HelpCircle, Image, ListChecks, School, Video, Zap, type LucideIcon } from 'lucide-react';
import type { BlockType } from '../../domain/post-blocks';

export const BLOCK_ICONS: Record<BlockType, LucideIcon> = {
  nkoSchools: School, nkoChecklist: ListChecks, nkoCost: BadgeDollarSign, nkoScholarship: Award, nkoTip: Zap, nkoFaq: HelpCircle, youtube: Video, image: Image,
};
