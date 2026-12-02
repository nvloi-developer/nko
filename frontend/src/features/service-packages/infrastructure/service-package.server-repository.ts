import 'server-only';
import { serverApi } from '@/shared/api/server-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { CACHE_TAGS } from '@/shared/constants/cache-tags';
import { PUBLIC_REVALIDATE_SECONDS } from '@/shared/constants/limits';
import type { Track } from '@/shared/constants/enums';
import type { ServicePackage } from '../domain/service-package.types';

export const servicePackageServerRepository = {
  async list(track: Track): Promise<ServicePackage[]> {
    const r = await serverApi<ServicePackage[]>(API_ROUTES.public.servicePackages, {
      query: { track }, next: { tags: [CACHE_TAGS.servicePackages], revalidate: PUBLIC_REVALIDATE_SECONDS },
    });
    return r.data;
  },
};
