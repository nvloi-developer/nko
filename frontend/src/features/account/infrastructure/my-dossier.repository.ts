'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { MyDossier, MyDossierListItem } from '../domain/my-dossier';

const P = API_ROUTES.public;

export const myDossierRepository = {
  list: async () => (await browserApi<MyDossierListItem[]>(P.myDossiers)).data,
  get: async (id: string) => (await browserApi<MyDossier>(P.myDossier(id))).data,
  consent: async (id: string) => { await browserApi<void>(P.myDossierConsent(id), { method: 'POST' }); },
};

export const myDossiersKey = ['me', 'dossiers'] as const;
