import { CacheTag } from '../../domain/constants/cache-tags';

export const CONTENT_REVALIDATOR = Symbol('CONTENT_REVALIDATOR');

/** Purges website cache after a CMS commit. Failures are logged, never roll back data. */
export interface ContentRevalidator {
  revalidate(tags: readonly CacheTag[]): Promise<void>;
}
