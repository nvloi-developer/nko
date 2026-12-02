import { useTranslations } from 'next-intl';
import { Mail, Phone } from 'lucide-react';
import { SITE_CONTACT } from '@/shared/constants/site';

/** Brass announcement bar (mockup v1.3.0). */
export function Topbar() {
  const t = useTranslations('topbar');
  return (
    <div className="topbar">
      <div className="wrap">
        <a href={SITE_CONTACT.hotlineHref}><Phone className="i" aria-hidden /> {SITE_CONTACT.hotline}</a>
        <span className="ann hide-m">{t('announcement')}</span>
        <div className="r row">
          <a className="hide-m" href={`mailto:${SITE_CONTACT.email}`}><Mail className="i" aria-hidden /> {SITE_CONTACT.email}</a>
          <span className="hide-m">{t('hours')} {SITE_CONTACT.hours}</span>
          <a href={SITE_CONTACT.social.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
          <a href={SITE_CONTACT.social.zalo} target="_blank" rel="noopener noreferrer">Zalo</a>
          <a className="hide-m" href={SITE_CONTACT.social.kakao} target="_blank" rel="noopener noreferrer">KakaoTalk</a>
        </div>
      </div>
    </div>
  );
}
