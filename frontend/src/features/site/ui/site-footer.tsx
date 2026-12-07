import { useTranslations } from 'next-intl';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { hotlineHref, type SiteSettings } from '@/features/site-settings/domain/site-settings';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { FooterConsultLink } from './footer-consult-link';

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const t = useTranslations();
  return (
    <footer className="footer">
      <div className="ft-top">
        <Link href={ROUTES.home} className="logo" aria-label="NKO"><BrandLogo tone="dark" /></Link>
        <p>{t('footer.about')}</p>
      </div>
      <div className="wrap">
        <div>
          <h5>{t('footer.study')}</h5>
          <ul>
            <li><Link href={ROUTES.packages('STUDY_FROM_VN')}>{t('nav.pkgVn')}</Link></li>
            <li><Link href={ROUTES.packages('MAJOR_IN_KR')}>{t('nav.pkgKr')}</Link></li>
            <li><Link href={ROUTES.schools}>{t('schoolFinder.title')}</Link></li>
            <li><Link href={ROUTES.posts}>{t('nav.posts')}</Link></li>
            <li><Link href={ROUTES.compare}>{t('footer.compare')}</Link></li>
            <li><Link href={ROUTES.favorites}>{t('footer.favs')}</Link></li>
          </ul>
        </div>
        <div>
          <h5>{t('footer.support')}</h5>
          <ul>
            <li><Link href={ROUTES.about}>{t('nav.about')}</Link></li>
            <li><FooterConsultLink label={t('nav.book')} /></li>
            <li><Link href={ROUTES.privacy}>{t('footer.privacy')}</Link></li>
          </ul>
        </div>
        <div>
          <h5>{t('topbar.hours')}</h5>
          <ul><li>{settings.hours}</li><li>{t('home.stats.support')}</li></ul>
        </div>
        <div>
          <h5>{t('footer.contact')}</h5>
          <ul className="ft-contact">
            <li><Phone className="i" aria-hidden /> <a href={hotlineHref(settings.hotline)}>{settings.hotline}</a></li>
            <li><Mail className="i" aria-hidden /> <a href={`mailto:${settings.email}`}>{settings.email}</a></li>
            <li><MapPin className="i" aria-hidden /> {settings.address}</li>
          </ul>
        </div>
      </div>
      <div className="bot"><span>{t('footer.rights')} {settings.license}</span><span>{t('footer.decree')}</span></div>
    </footer>
  );
}
