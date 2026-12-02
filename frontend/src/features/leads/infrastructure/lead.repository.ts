'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { SubmitLeadInput, SubmitLeadResult } from '../domain/lead';

export const leadRepository = {
  async submit(input: SubmitLeadInput, locale: string): Promise<SubmitLeadResult> {
    const r = await browserApi<{ ok: boolean; merged: boolean }>(API_ROUTES.public.leads, { method: 'POST', body: input, locale });
    return { merged: !!r.data.merged };
  },
};
