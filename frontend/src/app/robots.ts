import type { MetadataRoute } from 'next';
import { isProduction } from '@/shared/config/env';
import { absoluteUrl } from '@/features/site/seo/alternates';

/** Production: index the site, never the CMS/account. Anything else (local, staging): block everything. */
export default function robots(): MetadataRoute.Robots {
  if (!isProduction) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/auth', '/api', '/tai-khoan', '/*/tai-khoan', '/dang-nhap', '/dang-ky'] },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
