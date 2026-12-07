import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { toLocale } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { siteSettingsServerRepository } from '@/features/site-settings/infrastructure/site-settings.server-repository';
import { PageHead } from '@/features/site/ui/page-head';
import { alternates } from '@/features/site/seo/alternates';

type Props = { params: Promise<{ locale: string }> };
const SECTIONS = ['s1', 's2', 's3', 's4'] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: 'privacy' });
  return { title: t('title'), description: t('lead'), alternates: alternates(locale, ROUTES.privacy) };
}

/** Static policy page (consent links in lead/register forms point here). Content lives in messages privacy.* */
export default async function PrivacyPage({ params }: Props) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const [t, settings] = await Promise.all([getTranslations('privacy'), siteSettingsServerRepository.get()]);
  return (
    <>
      <PageHead crumbs={[t('title')]} title={t('title')} lead={t('lead')} />
      <div className="wrap" style={{ padding: '30px 22px 80px', maxWidth: 820 }}>
        <article className="card" style={{ padding: '30px 32px' }}>
          <p className="xs muted">{t('updated')}</p>
          {SECTIONS.map((s) => (
            <section key={s} className="mt24">
              <h2 style={{ fontSize: 22, color: 'var(--heading)', marginBottom: 8 }}>{t(`${s}t`)}</h2>
              <p style={{ color: 'var(--ink)' }}>{t(`${s}d`, { email: settings.email, hotline: settings.hotline })}</p>
            </section>
          ))}
        </article>
      </div>
    </>
  );
}
