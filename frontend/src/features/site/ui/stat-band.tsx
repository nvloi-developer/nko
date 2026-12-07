import { useTranslations } from 'next-intl';
import type { BAND_STAT_KEYS } from '@/features/site-settings/domain/site-settings';

/** "NKO qua những con số" band (home + Về chúng tôi). Values from CMS › Cấu hình website, labels from messages. */
export function StatBand({ stats }: { stats: { key: (typeof BAND_STAT_KEYS)[number]; value: string }[] }) {
  const t = useTranslations('home.band');
  return (
    <section className="statband">
      <div className="wrap">
        <p className="lbl">{t('label')}</p>
        <dl>{stats.map((s) => <div key={s.key}><dd>{s.value}</dd><dt>{t(s.key)}</dt></div>)}</dl>
      </div>
    </section>
  );
}
