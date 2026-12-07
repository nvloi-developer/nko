import 'server-only';
import { cache } from 'react';
import { serverApi } from '@/shared/api/server-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { CACHE_TAGS } from '@/shared/constants/cache-tags';
import { PUBLIC_REVALIDATE_SECONDS } from '@/shared/constants/limits';
import { SITE_SETTINGS_FALLBACK, type SiteSettings } from '../domain/site-settings';

export const siteSettingsServerRepository = {
  /** Cached per request and by tag (revalidated when staff save). Falls back so the layout never 500s. */
  get: cache(async (): Promise<SiteSettings> => {
    try {
      const r = await serverApi<SiteSettings>(API_ROUTES.public.siteSettings, {
        next: { tags: [CACHE_TAGS.siteSettings], revalidate: PUBLIC_REVALIDATE_SECONDS },
      });
      return r.data;
    } catch {
      return SITE_SETTINGS_FALLBACK;
    }
  }),
};
