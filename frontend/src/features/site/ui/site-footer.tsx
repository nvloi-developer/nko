import { useTranslations } from 'next-intl';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { SITE_CONTACT } from '@/shared/constants/site';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { FooterConsultLink } from './footer-consult-link';

export function SiteFooter() {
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
            <li><FooterConsultLink label={t('nav.book')} /></li>
            <li><Link href={ROUTES.privacy}>{t('footer.privacy')}</Link></li>
          </ul>
        </div>
        <div>
          <h5>{t('topbar.hours')}</h5>
          <ul><li>{SITE_CONTACT.hours}</li><li>{t('home.stats.support')}</li></ul>
        </div>
        <div>
          <h5>{t('footer.contact')}</h5>
          <ul className="ft-contact">
            <li><Phone className="i" aria-hidden /> <a href={SITE_CONTACT.hotlineHref}>{SITE_CONTACT.hotline}</a></li>
            <li><Mail className="i" aria-hidden /> <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a></li>
            <li><MapPin className="i" aria-hidden /> {SITE_CONTACT.address}</li>
          </ul>
        </div>
      </div>
      <div className="bot"><span>{t('footer.rights')} {SITE_CONTACT.license}</span><span>{t('footer.decree')}</span></div>
    </footer>
  );
}
