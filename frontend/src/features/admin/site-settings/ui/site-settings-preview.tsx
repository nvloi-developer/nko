'use client';
import { useTranslations } from 'next-intl';
import { BAND_STAT_KEYS, HERO_STAT_KEYS } from '@/features/site-settings/domain/site-settings';
import type { SiteSettingsForm } from '../domain/site-settings-form';

const dash = (v: string) => v.trim() || '—';

/** Right-hand "Hiện ở đâu trên website" panel: updates as the form changes (nothing is saved until Lưu). */
export function SiteSettingsPreview({ f }: { f: SiteSettingsForm }) {
  const t = useTranslations('admin.siteSettings');
  const th = useTranslations('home');
  const socials = ([['Facebook', f.facebook], ['Zalo', f.zalo], ['KakaoTalk', f.kakao]] as const).filter(([, v]) => v.trim()).map(([n]) => n);
  return (
    <aside className="ss-prev" aria-label={t('previewT')}>
      <section className="card">
        <h3>{t('previewT')}</h3>
        <div className="pv"><div className="t">{t('pvTopbar')}</div>
          <div className="pv-top"><span>Hotline <b>{dash(f.hotline)}</b> · {dash(f.email)} · {dash(f.hours)}</span><span>{socials.join(' · ')}</span></div>
        </div>
        <div className="pv"><div className="t">{t('pvHero')}</div>
          <dl className="pv-stats">{HERO_STAT_KEYS.map((k, i) => <div key={k}><dd>{dash(f.heroStats[i])}</dd><dt>{th(`stats.${k}`)}</dt></div>)}</dl>
        </div>
        <div className="pv"><div className="t">{t('pvBand')}</div>
          <dl className="pv-stats band">{BAND_STAT_KEYS.map((k, i) => <div key={k}><dd>{dash(f.bandStats[i])}</dd><dt>{th(`band.${k}`)}</dt></div>)}</dl>
        </div>
        <div className="pv"><div className="t">{t('pvFooter')}</div>
          <div className="pv-foot"><b>NKO</b> · {dash(f.address)}<br />Hotline {dash(f.hotline)} · {dash(f.email)}<br />{dash(f.license)}</div>
        </div>
        <div className="pv"><div className="t">{t('pvFab')}</div>
          <div className="pv-fab"><p>{t('pvFabNote')}</p>
            <div className="fabs">{f.zalo.trim() && <span>Zalo</span>}{f.messenger.trim() && <span>Mess</span>}<span>{t('pvCall')}</span></div>
          </div>
        </div>
      </section>
    </aside>
  );
}
