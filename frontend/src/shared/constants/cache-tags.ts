// Shared with backend shared/domain/constants/cache-tags.ts — backend sends, frontend revalidates.
export const CACHE_TAGS = {
  schools: 'schools',
  catalog: 'catalog',
  servicePackages: 'service-packages',
  posts: 'posts',
  siteSettings: 'site-settings',
} as const;
export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];
export const isCacheTag = (v: unknown): v is CacheTag => Object.values(CACHE_TAGS).includes(v as CacheTag);
