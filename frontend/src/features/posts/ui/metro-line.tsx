'use client';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { POST_STAGES } from '@/shared/constants/enums';

type Props = {
  /** Highlighted station(s). */
  selected: number | number[] | null;
  counts?: Record<number, number>;
  /** Small dots only (article header). */
  mini?: boolean;
  /** Link mode (list page): href per station, built by the (server) caller … */
  hrefs?: Partial<Record<number, string>>;
  /** … or button mode (homepage tabs swap in place). */
  onSelect?: (stage: number) => void;
  label?: string;
};

/** The journey drawn as one Seoul metro line: 6 stations, empty stations disabled. */
export function MetroLine({ selected, counts = {}, mini, hrefs, onSelect, label }: Props) {
  const t = useTranslations('posts');
  const isOn = (s: number) => (Array.isArray(selected) ? selected.includes(s) : selected === s);
  return (
    <div className={`metro ${mini ? 'mini' : ''}`} role={mini ? 'img' : 'group'} aria-label={label ?? t('journeyLabel')}>
      {POST_STAGES.map((s) => {
        const name = t(`stages.${s}`);
        const inner = (
          <>
            <span className="dot">{s}</span>
            {!mini && <><b>{t(`stagesShort.${s}`)}</b><small>{t('count', { n: counts[s] ?? 0 })}</small></>}
          </>
        );
        const cls = `st ${isOn(s) ? 'on' : ''}`;
        if (mini) return <span key={s} className={cls} title={name}>{inner}</span>;
        const empty = !(counts[s] ?? 0);
        const href = hrefs?.[s];
        if (href && !empty) {
          return <Link key={s} className={cls} href={href} aria-current={isOn(s) ? 'true' : undefined} title={name} scroll={false}>{inner}</Link>;
        }
        return (
          <button key={s} type="button" className={cls} title={name} disabled={empty} aria-pressed={isOn(s)} onClick={() => onSelect?.(s)}>{inner}</button>
        );
      })}
    </div>
  );
}
