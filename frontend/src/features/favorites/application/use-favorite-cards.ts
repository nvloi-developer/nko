'use client';
import { useMemo } from 'react';
import { useLocale } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { MAX_CARD_IDS } from '@/shared/constants/limits';
import type { SchoolCard } from '@/features/schools/domain/school.types';
import { schoolBrowserRepository } from '@/features/schools/infrastructure/school.browser-repository';
import { apiFavoriteStore } from '../infrastructure/api-favorite.store';
import { useFavorites } from './favorites-provider';

async function guestCards(ids: string[], locale: string): Promise<SchoolCard[]> {
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += MAX_CARD_IDS) chunks.push(ids.slice(i, i + MAX_CARD_IDS));
  return (await Promise.all(chunks.map((c) => schoolBrowserRepository.cards(c, locale)))).flat();
}

/**
 * Cards of the current favorites. Signed-in → GET /public/me/favorite-schools; guest → cards by localStorage ids.
 * The list is filtered by the live id set so un-starring removes a card instantly (no refetch needed).
 */
export function useFavoriteCards() {
  const locale = useLocale();
  const { ids, ready, isGuest } = useFavorites();
  const fetchKey = isGuest ? [...ids].sort().join(',') : 'me';
  const query = useQuery({
    queryKey: ['favorites', 'cards', locale, isGuest ? 'guest' : 'user', fetchKey],
    queryFn: () => (isGuest ? guestCards(ids, locale) : apiFavoriteStore.cards(locale)),
    enabled: ready,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
  const cards = useMemo(() => (query.data ?? []).filter((c) => ids.includes(c.id)), [query.data, ids]);
  return { cards, count: ready ? ids.length : null, isGuest, loading: !ready || (query.isPending && ids.length > 0), error: query.isError, retry: query.refetch };
}
