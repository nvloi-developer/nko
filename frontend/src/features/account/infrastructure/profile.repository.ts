'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { Track } from '@/shared/constants/enums';
import type { Profile, UpdateProfileInput } from '../domain/profile.types';

export const profileRepository = {
  async me(): Promise<Profile> {
    return (await browserApi<Profile>(API_ROUTES.public.me)).data;
  },
  async update(input: UpdateProfileInput): Promise<Profile> {
    return (await browserApi<Profile>(API_ROUTES.public.me, { method: 'PATCH', body: input })).data;
  },
  async onboarding(profileType: Track, fullName?: string): Promise<Profile> {
    return (await browserApi<Profile>(API_ROUTES.public.onboarding, { method: 'POST', body: { profileType, fullName } })).data;
  },
};
