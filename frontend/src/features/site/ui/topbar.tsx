import { useTranslations } from 'next-intl';
import { Mail, Phone } from 'lucide-react';
import { hotlineHref, type SiteSettings } from '@/features/site-settings/domain/site-settings';

const SOCIAL_LINKS = [
  { key: 'facebook', label: 'Facebook', className: undefined },
  { key: 'zalo', label: 'Zalo', className: undefined },
  { key: 'kakao', label: 'KakaoTalk', className: 'hide-m' },
] as const;

/** Brass announcement bar (mockup v1.3.0). Values come from CMS › Cấu hình website; empty links are hidden. */
export function Topbar({ settings }: { settings: SiteSettings }) {
  const t = useTranslations('topbar');
  return (
    <div className="topbar">
      <div className="wrap">
        <a href={hotlineHref(settings.hotline)}><Phone className="i" aria-hidden /> {settings.hotline}</a>
        <span className="ann hide-m">{t('announcement')}</span>
        <div className="r row">
          <a className="hide-m" href={`mailto:${settings.email}`}><Mail className="i" aria-hidden /> {settings.email}</a>
          <span className="hide-m">{t('hours')} {settings.hours}</span>
          {SOCIAL_LINKS.map(({ key, label, className }) => {
            const href = settings[key];
            return href ? <a key={key} className={className} href={href} target="_blank" rel="noopener noreferrer">{label}</a> : null;
          })}
        </div>
      </div>
    </div>
  );
}
