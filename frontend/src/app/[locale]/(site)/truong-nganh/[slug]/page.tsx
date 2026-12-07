import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { MapPin } from 'lucide-react';
import { toLocale } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { formatNumber, schoolInitials } from '@/shared/lib/format';
import { LOCALE_INTL } from '@/shared/config/i18n';
import { alternates, absoluteUrl, localizedPath } from '@/features/site/seo/alternates';
import { BackButton } from '@/features/site/ui/back-button';
import { TrackOnMount } from '@/features/analytics/ui/track-on-mount';
import { LeadForm } from '@/features/leads/ui/lead-form';
import { schoolServerRepository } from '@/features/schools/infrastructure/school.server-repository';
import { SchoolArt } from '@/features/schools/ui/school-art';
import { TierBadge } from '@/features/schools/ui/tier-badge';
import { TuitionAmount } from '@/features/schools/ui/tuition-amount';
import { SchoolHeroActions } from '@/features/schools/ui/detail/school-hero-actions';
import { SchoolDetailTabs } from '@/features/schools/ui/detail/school-detail-tabs';
import { DetailMobileCta } from '@/features/schools/ui/detail/detail-mobile-cta';
import { SchoolPosts } from '@/features/posts/ui/school-posts';

type Props = { params: Promise<{ locale: string; slug: string }> };

/** No school is built ahead: each one is rendered on its first visit, then cached (ISR) and refreshed by the CMS
 *  cache tags. Without this the page would render on every request (MASTER_PROMPT §7). */
export function generateStaticParams(): { slug: string }[] {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = toLocale(raw);
  setRequestLocale(locale);
  const s = await schoolServerRepository.bySlug(slug);
  if (!s) return {};
  const title = s.seoTitle ?? s.name;
  const description = s.seoDescription ?? s.shortDescription ?? undefined;
  return { title, description, alternates: alternates(locale, ROUTES.school(slug)), openGraph: { title, description, images: s.coverUrl ? [s.coverUrl] : undefined } };
}

/** School detail (MASTER_PROMPT §2.7): hero with Back, quick facts, tabbed frame, sticky lead form. */
export default async function SchoolDetailPage({ params }: Props) {
  const { locale: raw, slug } = await params;
  const locale = toLocale(raw);
  setRequestLocale(locale);
  const s = await schoolServerRepository.bySlug(slug);
  if (!s) notFound();
  const t = await getTranslations();
  const intl = LOCALE_INTL[locale];
  const hero = { id: s.id, slug: s.slug, name: s.name };
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'CollegeOrUniversity', name: s.name, alternateName: s.koreanName,
    url: absoluteUrl(localizedPath(locale, ROUTES.school(s.slug))), sameAs: s.websiteUrl ?? undefined, image: s.coverUrl ?? undefined,
    foundingDate: s.foundedYear ? String(s.foundedYear) : undefined,
    address: s.address ? { '@type': 'PostalAddress', streetAddress: s.address, addressLocality: s.city ?? undefined, addressCountry: 'KR' } : undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <TrackOnMount type="SCHOOL_VIEW" schoolId={s.id} />
      <section className="dhero">
        <SchoolArt coverUrl={s.coverUrl} koreanName={s.koreanName} big priority alt={s.name} />
        <div className="ov" />
        <div className="wrap dhero-top"><BackButton variant="hero" /></div>
        <div className="wrap">
          {/* eslint-disable-next-line @next/next/no-img-element -- CMS logo (often SVG), tiny, from Supabase Storage */}
          <div className="dlogo">{s.logoUrl ? <img src={s.logoUrl} alt="" style={{ width: '70%', height: '70%', objectFit: 'contain' }} /> : schoolInitials(s.name)}</div>
          <div>
            <div className="row wrapf" style={{ gap: 6, marginBottom: 6 }}>
              <TierBadge tier={s.topTier} />
              {s.ownership && <span className="badge">{t(`enums.ownership.${s.ownership}`)}</span>}
              {s.city && <span className="badge"><MapPin className="i" style={{ width: 14, height: 14 }} aria-hidden /> {s.city}</span>}
            </div>
            <h1>{s.name}</h1>
            <div className="kr">
              <span lang="ko">{s.koreanName}</span>
              {s.foundedYear && <> · {t('schoolDetail.founded')} {s.foundedYear}</>}
              {s.websiteUrl && <> · <a href={s.websiteUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>{s.websiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a></>}
            </div>
          </div>
          <SchoolHeroActions school={hero} />
        </div>
      </section>
      <div className="wrap">
        <div className="facts">
          <div><small>{t('schoolCard.from')}</small><TuitionAmount krw={s.minTuitionKrw} suffix={t('schoolCard.perYear')} /></div>
          <div><small>{t('schoolCard.topik')}</small><b>{s.minTopik == null ? t('schoolCard.noData') : s.minTopik ? t('schoolCard.topikPlus', { n: s.minTopik }) : t('schoolCard.topikNone')}</b></div>
          <div><small>{t('schoolDetail.students')}</small><b>{s.totalStudents != null ? formatNumber(s.totalStudents, intl) : '—'}</b></div>
          <div><small>{t('schoolDetail.intl')}</small><b>{s.internationalStudents != null ? formatNumber(s.internationalStudents, intl) : '—'}</b></div>
          <div><small>{t('schoolDetail.dorm')}</small><b>{s.hasDormitory ? t('schoolDetail.dormYes') : t('schoolDetail.dormNo')}</b></div>
          <div><small>{t('schoolDetail.intakes')}</small><b>{s.intakes.length ? s.intakes.map((i) => t(`enums.intake.${i}`)).join(', ') : '—'}</b></div>
        </div>
      </div>
      <div className="wrap dgrid">
        <Suspense fallback={<div className="card dtabs" style={{ minHeight: 460 }} />}>
          <SchoolDetailTabs school={s} />
        </Suspense>
        <aside className="sticky-side hide-m">
          <div className="lead-card">
            <div className="tt">{t('schoolDetail.formT')}</div>
            <div className="st">{t('schoolDetail.formD')}</div>
            <LeadForm idPrefix="detail" source="SCHOOL_DETAIL" schools={[{ id: s.id, name: s.name }]} />
          </div>
        </aside>
      </div>
      <SchoolPosts schoolId={s.id} />
      <DetailMobileCta school={hero} />
    </>
  );
}
