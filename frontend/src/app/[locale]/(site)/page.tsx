import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { BAND_STATS, HERO_STATS, PARTNERS, SITE_CONTACT } from '@/shared/constants/site';
import { settle } from '@/shared/lib/settle';
import { ErrorState } from '@/shared/ui/states';
import { Scene } from '@/features/site/ui/scene';
import { CtaBand } from '@/features/site/ui/cta-band';
import { postServerRepository } from '@/features/posts/infrastructure/post.server-repository';
import { HomeJourney } from '@/features/posts/ui/home-journey';
import { HeroConsultButton, HOME_LEAD_ID } from '@/features/home/ui/hero-consult-button';
import { AboutArt } from '@/features/home/ui/about-art';
import { LeadForm } from '@/features/leads/ui/lead-form';
import { SchoolQuickSearch } from '@/features/schools/ui/school-quick-search';
import { SchoolGrid } from '@/features/schools/ui/school-grid';
import { schoolServerRepository } from '@/features/schools/infrastructure/school.server-repository';
import { PricingGrid } from '@/features/service-packages/ui/pricing-card';
import { servicePackageServerRepository } from '@/features/service-packages/infrastructure/service-package.server-repository';
import { toLocale } from '@/shared/config/i18n';
import { alternates } from '@/features/site/seo/alternates';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: alternates(locale, ROUTES.home) };
}

/** Home — section order of mockup v1.3.0 (MASTER_PROMPT §2.2). */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations();
  const [featured, packages, journey] = await Promise.all([settle(schoolServerRepository.featured()), settle(servicePackageServerRepository.list('STUDY_FROM_VN')), postServerRepository.journey()]);

  return (
    <>
      <section className="hero">
        <Scene priority />
        <div className="wrap">
          <h1>{t('home.hero.title')}</h1>
          <p className="sub">{t('home.hero.sub')}</p>
          <div className="acts row">
            <HeroConsultButton label={t('home.hero.ctaConsult')} />
            <Link href={ROUTES.schools} className="btn btn-cream">{t('home.hero.ctaSchools')}</Link>
          </div>
          <dl className="stx">{HERO_STATS.map((s) => <div key={s.key}><dd>{s.value}</dd><dt>{t(`home.stats.${s.key}`)}</dt></div>)}</dl>
        </div>
      </section>

      <section className="sec about" aria-labelledby="about-t">
        <div className="wrap">
          <p className="lbl">{t('home.about.label')}</p>
          <h2 className="h2" id="about-t">{t('home.about.title')}</h2>
          <div className="about-grid">
            <AboutArt caption="Seoul" alt={t('common.illustrative')} />
            <div>
              <p className="about-d">{t('home.about.desc')}</p>
              <dl className="promises">{([1, 2, 3, 4] as const).map((n) => <div key={n}><dt>{t(`home.why.${n}t`)}</dt><dd>{t(`home.why.${n}d`)}</dd></div>)}</dl>
            </div>
          </div>
        </div>
      </section>

      <section className="leadsec" aria-labelledby="lead-t">
        <div className="wrap">
          <div className="lead-copy">
            <p className="lbl">{t('home.lead.label')}</p>
            <h2 className="h2" id="lead-t">{t('home.lead.title')}</h2>
            <p>{t('home.lead.desc')}</p>
            <ul className="contact">
              <li><small>Hotline</small><b>{SITE_CONTACT.hotline}</b></li>
              <li><small>{t('topbar.hours')}</small><b>{SITE_CONTACT.hours}</b></li>
            </ul>
          </div>
          <div className="lead-card" id={HOME_LEAD_ID}>
            <div className="tt">{t('leadForm.title')}</div>
            <div className="st">{t('leadForm.sub')}</div>
            <LeadForm idPrefix="home" source="HOME_HERO" />
          </div>
        </div>
      </section>

      <div className="partners">
        <div className="wrap">
          <p className="lbl">{t('home.partners.label')}</p>
          <ul>{PARTNERS.map((p) => <li key={p.en}><span lang="ko">{p.ko}</span><b>{p.en}</b></li>)}</ul>
        </div>
      </div>

      <section className="sec schools" aria-labelledby="schools-t">
        <div className="wrap">
          <p className="lbl">{t('home.schools.label')}</p>
          <h2 className="h2" id="schools-t">{t('home.schools.title')}</h2>
          <p className="lead">{t('home.schools.lead')}</p>
          <SchoolQuickSearch />
          {featured.ok
            ? <SchoolGrid schools={featured.value} />
            : <ErrorState title={t('loadError.t')} description={t('loadError.d')} />}
          <p className="center mt32"><Link href={ROUTES.schools} className="btn btn-cream">{t('home.schools.adv')}</Link></p>
        </div>
      </section>

      <section className="sec steps-sec" aria-labelledby="steps-t">
        <div className="wrap">
          <p className="lbl">{t('home.steps.label')}</p>
          <h2 className="h2" id="steps-t">{t('home.steps.title')}</h2>
          <ol className="steps5">{([1, 2, 3, 4, 5] as const).map((n) => <li key={n}><span className="n">{n}</span><h4>{t(`home.steps.s${n}t`)}</h4><p>{t(`home.steps.s${n}d`)}</p></li>)}</ol>
        </div>
      </section>

      <section className="sec pk-sec" aria-labelledby="pk-t">
        <div className="wrap">
          <p className="lbl">{t('home.packages.label')}</p>
          <h2 className="h2" id="pk-t">{t('packages.title')}</h2>
          <p className="lead">{t('packages.lead')}</p>
          {packages.ok ? <PricingGrid packages={packages.value} /> : <div className="mt32"><ErrorState title={t('loadError.t')} description={t('loadError.d')} /></div>}
          <p className="center mt32"><Link href={ROUTES.packages('MAJOR_IN_KR')} className="ulink">{t('packages.seeKr').replace(/\s*→\s*$/, '')}</Link></p>
        </div>
      </section>

      {journey && <HomeJourney data={journey} />}

      <section className="statband">
        <div className="wrap">
          <p className="lbl">{t('home.band.label')}</p>
          <dl>{BAND_STATS.map((s) => <div key={s.key}><dd>{s.value}</dd><dt>{t(`home.band.${s.key}`)}</dt></div>)}</dl>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
