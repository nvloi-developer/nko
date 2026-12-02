import { useTranslations } from 'next-intl';
import { Scene } from './scene';
import { OpenLeadButton } from '@/features/leads/ui/open-lead-button';

/** Closing CTA with the night photo (mockup Cta13). */
export function CtaBand() {
  const t = useTranslations('home');
  return (
    <section className="ctaband">
      <Scene />
      <div className="wrap">
        <p className="lbl">{t('cta.label')}</p>
        <h3>{t('cta.title')}</h3>
        <p>{t('cta.sub')}</p>
        <OpenLeadButton context={{ source: 'HOME_HERO' }}>{t('hero.ctaConsult')}</OpenLeadButton>
      </div>
    </section>
  );
}
