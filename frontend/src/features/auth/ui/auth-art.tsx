import { useTranslations } from 'next-intl';
import { heroStats, type SiteSettings } from '@/features/site-settings/domain/site-settings';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { Scene } from '@/features/site/ui/scene';

/** Left half of the auth pages: Seoul night scene + centred logo + 2 stats (mockup v1.3.0 AuthArt). Hidden on mobile. */
export function AuthArt({ settings }: { settings: SiteSettings }) {
  const t = useTranslations();
  return (
    <div className="art" aria-hidden>
      <Scene />
      <div style={{ position: 'relative', textAlign: 'center' }}>
        <div className="logo" style={{ display: "flex", justifyContent: "center" }}><BrandLogo tone="dark" alt="" /></div>
        <h2>{t('auth.artT')}</h2>
        <p>{t('auth.artD')}</p>
        <dl className="stx">
          {heroStats(settings).slice(0, 2).map((s) => (
            <div key={s.key}><dd>{s.value}</dd><dt>{t(`home.stats.${s.key}`)}</dt></div>
          ))}
        </dl>
      </div>
    </div>
  );
}

/** Split layout shared by login and register. */
export function AuthShell({ settings, children }: { settings: SiteSettings; children: React.ReactNode }) {
  return (
    <div className="auth">
      <AuthArt settings={settings} />
      <div className="form"><div className="box">{children}</div></div>
    </div>
  );
}
