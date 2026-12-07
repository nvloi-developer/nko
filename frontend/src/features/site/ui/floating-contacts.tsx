import { MessageCircle, Phone } from 'lucide-react';
import { hotlineHref, type SiteSettings } from '@/features/site-settings/domain/site-settings';

/** Zalo · Messenger · Call (no AI button). Zalo/Messenger links come from CMS; empty = button hidden. */
export function FloatingContacts({ settings }: { settings: SiteSettings }) {
  return (
    <div className="fab">
      {settings.zalo && <a className="zalo" href={settings.zalo} target="_blank" rel="noopener noreferrer" title="Zalo" aria-label="Zalo">Zalo</a>}
      {settings.messenger && <a className="msg" href={settings.messenger} target="_blank" rel="noopener noreferrer" title="Messenger" aria-label="Messenger"><MessageCircle className="i" aria-hidden /></a>}
      <a className="call" href={hotlineHref(settings.hotline)} title={settings.hotline} aria-label={settings.hotline}><Phone className="i" aria-hidden /></a>
    </div>
  );
}
