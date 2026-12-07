import type { MetadataRoute } from 'next';
import { DEFAULT_LOCALE, LOCALES } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { settle } from '@/shared/lib/settle';
import { absoluteUrl, localizedPath } from '@/features/site/seo/alternates';
import { schoolServerRepository } from '@/features/schools/infrastructure/school.server-repository';
import { postServerRepository } from '@/features/posts/infrastructure/post.server-repository';

const STATIC_PATHS = [ROUTES.home, ROUTES.packages('STUDY_FROM_VN'), ROUTES.packages('MAJOR_IN_KR'), ROUTES.schools, ROUTES.posts, ROUTES.about, ROUTES.privacy];

/** Public pages × 3 locales with hreflang alternates. Account/auth/favorites/compare are noindex and left out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [schools, posts] = await Promise.all([settle(schoolServerRepository.allSlugs()), settle(postServerRepository.allSlugs())]);
  const paths = [...STATIC_PATHS, ...(schools.ok ? schools.value.map(ROUTES.school) : [])];
  const pages = paths.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: absoluteUrl(localizedPath(locale, path)),
      alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, absoluteUrl(localizedPath(l, path))])) },
      changeFrequency: path.startsWith(ROUTES.schools) ? ('weekly' as const) : ('monthly' as const),
      priority: path === ROUTES.home ? 1 : 0.7,
    })),
  );
  // Articles: Vietnamese is the only guaranteed language (KO/EN are optional, no fallback), so list the VI URL only.
  const articles = (posts.ok ? posts.value : []).map((slug) => ({
    url: absoluteUrl(localizedPath(DEFAULT_LOCALE, ROUTES.post(slug))), changeFrequency: 'weekly' as const, priority: 0.6,
  }));
  return [...pages, ...articles];
}

export const revalidate = 3600;
