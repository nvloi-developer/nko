import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { ROUTES, TRACK_SLUG, trackFromSlug } from '@/shared/constants/routes';
import { TRACKS } from '@/shared/constants/enums';
import { routing } from '@/i18n/routing';
import { toLocale } from '@/shared/config/i18n';
import { settle } from '@/shared/lib/settle';
import { ErrorState } from '@/shared/ui/states';
import { PageHead } from '@/features/site/ui/page-head';
import { CtaBand } from '@/features/site/ui/cta-band';
import { alternates } from '@/features/site/seo/alternates';
import { PricingGrid } from '@/features/service-packages/ui/pricing-card';
import { servicePackageServerRepository } from '@/features/service-packages/infrastructure/service-package.server-repository';

type Props = { params: Promise<{ locale: string; trackSlug: string }> };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => TRACKS.map((tr) => ({ locale, trackSlug: TRACK_SLUG[tr] })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, trackSlug } = await params;
  const track = trackFromSlug(trackSlug);
  if (!track) return {};
  const t = await getTranslations({ locale: toLocale(locale), namespace: 'packages' });
  const vn = track === 'STUDY_FROM_VN';
  return { title: vn ? t('vnTitle') : t('krTitle'), description: vn ? t('vnLead') : t('krLead'), alternates: alternates(locale, ROUTES.packages(track)) };
}

/** One page for both tracks (DRY) — slug ↔ Track mapping lives in ROUTES (nko-frontend §2). */
export default async function PackagesPage({ params }: Props) {
  const { locale: raw, trackSlug } = await params;
  const locale = toLocale(raw);
  const track = trackFromSlug(trackSlug);
  if (!track) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();
  const vn = track === 'STUDY_FROM_VN';
  const pkgs = await settle(servicePackageServerRepository.list(track));
  return (
    <>
      <PageHead crumbs={[t('nav.packages'), vn ? t('nav.pkgVn') : t('nav.pkgKr')]} title={vn ? t('packages.vnTitle') : t('packages.krTitle')} lead={vn ? t('packages.vnLead') : t('packages.krLead')}>
        <div className="seg" role="tablist">
          <Link href={ROUTES.packages('STUDY_FROM_VN')} className={vn ? 'on' : undefined} role="tab" aria-selected={vn}>{t('nav.pkgVn')}</Link>
          <Link href={ROUTES.packages('MAJOR_IN_KR')} className={vn ? undefined : 'on'} role="tab" aria-selected={!vn}>{t('nav.pkgKr')}</Link>
        </div>
      </PageHead>
      <section className="sec pk-sec">
        <div className="wrap">
          {pkgs.ok ? <PricingGrid packages={pkgs.value} /> : <ErrorState title={t('loadError.t')} description={t('loadError.d')} />}
          <p className="center mt32">
            <Link href={ROUTES.packages(vn ? 'MAJOR_IN_KR' : 'STUDY_FROM_VN')} className="ulink">{(vn ? t('packages.seeKr') : t('packages.seeVn')).replace(/\s*→\s*$/, '')}</Link>
          </p>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
