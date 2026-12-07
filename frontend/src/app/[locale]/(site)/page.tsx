import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { PARTNERS } from '@/shared/constants/site';
import { settle } from '@/shared/lib/settle';
import { ErrorState } from '@/shared/ui/states';
import { Scene } from '@/features/site/ui/scene';
import { CtaBand } from '@/features/site/ui/cta-band';
import { postServerRepository } from '@/features/posts/infrastructure/post.server-repository';
import { HomeJourney } from '@/features/posts/ui/home-journey';
import { HeroConsultButton, HOME_LEAD_ID } from '@/features/home/ui/hero-consult-button';
import { LeadForm } from '@/features/leads/ui/lead-form';
import { SchoolQuickSearch } from '@/features/schools/ui/school-quick-search';
import { SchoolGrid } from '@/features/schools/ui/school-grid';
import { schoolServerRepository } from '@/features/schools/infrastructure/school.server-repository';
import { PackageChooser } from '@/features/service-packages/ui/package-chooser';
import { servicePackageServerRepository } from '@/features/service-packages/infrastructure/service-package.server-repository';
import { siteSettingsServerRepository } from '@/features/site-settings/infrastructure/site-settings.server-repository';
import { StatBand } from '@/features/site/ui/stat-band';
import { StepsSection } from '@/features/site/ui/steps-section';
import { bandStats, heroStats } from '@/features/site-settings/domain/site-settings';
import { toLocale } from '@/shared/config/i18n';
import { alternates } from '@/features/site/seo/alternates';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: alternates(locale, ROUTES.home) };
}

/** Home — mockup v1.3.0, package chooser under the hero (mockup v4, MASTER_PROMPT §2.2 v1.2). About content lives on /ve-chung-toi. */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations();
  const [featured, vnPackages, krPackages, journey, settings] = await Promise.all([
    settle(schoolServerRepository.featured()),
    settle(servicePackageServerRepository.list('STUDY_FROM_VN')),
    settle(servicePackageServerRepository.list('MAJOR_IN_KR')),
    postServerRepository.journey(),
    siteSettingsServerRepository.get(),
  ]);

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
          <dl className="stx">{heroStats(settings).map((s) => <div key={s.key}><dd>{s.value}</dd><dt>{t(`home.stats.${s.key}`)}</dt></div>)}</dl>
        </div>
      </section>

      <section className="sec pk-sec pk-choose" aria-labelledby="pk-t">
        <div className="wrap">
          <p className="lbl">{t('home.packages.label')}</p>
          <h2 className="h2" id="pk-t">{t('packages.title')}</h2>
          <p className="lead">{t('packages.lead')}</p>
          <PackageChooser packages={{ STUDY_FROM_VN: vnPackages.ok ? vnPackages.value : null, MAJOR_IN_KR: krPackages.ok ? krPackages.value : null }} />
        </div>
      </section>

      <section className="leadsec" aria-labelledby="lead-t">
        <div className="wrap">
          <div className="lead-copy">
            <p className="lbl">{t('home.lead.label')}</p>
            <h2 className="h2" id="lead-t">{t('home.lead.title')}</h2>
            <p>{t('home.lead.desc')}</p>
            <ul className="contact">
              <li><small>Hotline</small><b>{settings.hotline}</b></li>
              <li><small>{t('topbar.hours')}</small><b>{settings.hours}</b></li>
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

      <StepsSection />

      {journey && <HomeJourney data={journey} />}

      <StatBand stats={bandStats(settings)} />

      <CtaBand />
    </>
  );
}
