// Shared with frontend/src/shared/constants/cache-tags.ts — backend sends, frontend revalidates.
export const CACHE_TAGS = {
  schools: 'schools',
  catalog: 'catalog',
  servicePackages: 'service-packages',
  posts: 'posts',
  siteSettings: 'site-settings',
} as const;
export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];
