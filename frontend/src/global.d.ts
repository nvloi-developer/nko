import type { routing } from '@/i18n/routing';
import type messages from '../messages/vi.json';
import type adminMessages from '../messages/admin/vi.json';

declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    // Website namespaces (vi/ko/en) + the CMS namespace `admin` (Vietnamese only, loaded by app/admin only).
    Messages: typeof messages & { admin: typeof adminMessages };
  }
}
