import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { toLocale } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { PageHead } from '@/features/site/ui/page-head';
import { CtaBand } from '@/features/site/ui/cta-band';
import { alternates } from '@/features/site/seo/alternates';
import { AboutArt } from '@/features/home/ui/about-art';

type Props = { params: Promise<{ locale: string }> };
const PROMISES = [1, 2, 3, 4] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'about' });
  return { title: t('title'), description: t('metaDesc'), alternates: alternates(locale, ROUTES.about) };
}

/** Về chúng tôi (mockup v4): former home "Về NKO" block (story + 4 promises) + CTA. The 5 steps and the numbers band stay on the home page only (Ngọc, 07/12/2026). */
export default async function AboutPage({ params }: Props) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHead crumbs={[t('about.title')]} title={t('about.title')} lead={t('footer.about')} />

      <section className="sec about" aria-labelledby="about-t">
        <div className="wrap">
          <p className="lbl">{t('about.storyLabel')}</p>
          <h2 className="h2" id="about-t">{t('about.storyTitle')}</h2>
          <div className="about-grid">
            <AboutArt caption="Seoul" alt={t('common.illustrative')} />
            <div>
              <p className="about-d">{t('about.storyDesc')}</p>
              <dl className="promises">{PROMISES.map((n) => <div key={n}><dt>{t(`home.why.${n}t`)}</dt><dd>{t(`home.why.${n}d`)}</dd></div>)}</dl>
            </div>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
