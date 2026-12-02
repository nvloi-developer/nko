import type { MetadataRoute } from 'next';
import { LOCALES } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { settle } from '@/shared/lib/settle';
import { absoluteUrl, localizedPath } from '@/features/site/seo/alternates';
import { schoolServerRepository } from '@/features/schools/infrastructure/school.server-repository';

const STATIC_PATHS = [ROUTES.home, ROUTES.packages('STUDY_FROM_VN'), ROUTES.packages('MAJOR_IN_KR'), ROUTES.schools, ROUTES.privacy];

/** Public pages × 3 locales with hreflang alternates. Account/auth/favorites/compare are noindex and left out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const schools = await settle(schoolServerRepository.allSlugs());
  const paths = [...STATIC_PATHS, ...(schools.ok ? schools.value.map(ROUTES.school) : [])];
  return paths.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: absoluteUrl(localizedPath(locale, path)),
      alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, absoluteUrl(localizedPath(l, path))])) },
      changeFrequency: path.startsWith(ROUTES.schools) ? 'weekly' : 'monthly',
      priority: path === ROUTES.home ? 1 : 0.7,
    })),
  );
}

export const revalidate = 3600;
