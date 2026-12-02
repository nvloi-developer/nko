import { Award } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { TopTier } from '@/shared/constants/enums';

export function TierBadge({ tier }: { tier: TopTier | null }) {
  const t = useTranslations('enums.topTier');
  if (!tier) return null;
  return <span className="badge b-brand"><Award className="i" style={{ width: 14, height: 14 }} aria-hidden />{t(tier)}</span>;
}
