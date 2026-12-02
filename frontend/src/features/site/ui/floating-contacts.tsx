import { MessageCircle, Phone } from 'lucide-react';
import { SITE_CONTACT } from '@/shared/constants/site';

/** Zalo · Messenger · Call (no AI button — MASTER_PROMPT v0.3). */
export function FloatingContacts() {
  return (
    <div className="fab">
      <a className="zalo" href={SITE_CONTACT.social.zalo} target="_blank" rel="noopener noreferrer" title="Zalo" aria-label="Zalo">Zalo</a>
      <a className="msg" href={SITE_CONTACT.social.messenger} target="_blank" rel="noopener noreferrer" title="Messenger" aria-label="Messenger"><MessageCircle className="i" aria-hidden /></a>
      <a className="call" href={SITE_CONTACT.hotlineHref} title={SITE_CONTACT.hotline} aria-label={SITE_CONTACT.hotline}><Phone className="i" aria-hidden /></a>
    </div>
  );
}
