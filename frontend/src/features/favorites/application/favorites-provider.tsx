'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { useToast } from '@/shared/ui/toast';
import { useAuth } from '@/features/auth/application/auth-provider';
import type { FavoriteStore } from '../domain/favorite-store';
import { localFavoriteStore } from '../infrastructure/local-favorite.store';
import { apiFavoriteStore } from '../infrastructure/api-favorite.store';

interface FavoritesValue {
  ids: string[];
  ready: boolean;
  isFavorite: (id: string) => boolean;
  toggle: (id: string) => Promise<void>;
  isGuest: boolean;
}

const FavoritesContext = createContext<FavoritesValue | null>(null);

/** Picks the store by auth state, merges guest favorites once after sign-in, optimistic toggle with rollback. */
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const t = useTranslations('toast');
  const tErr = useTranslations('errors');
  const toast = useToast();
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const prevStatus = useRef(status);
  const isGuest = status !== 'authenticated';
  const store: FavoriteStore = isGuest ? localFavoriteStore : apiFavoriteStore;

  useEffect(() => {
    if (status === 'loading') return;
    let alive = true;
    (async () => {
      if (status === 'authenticated') {
        const local = await localFavoriteStore.ids();
        if (local.length) {
          try {
            await apiFavoriteStore.merge(local);
            localFavoriteStore.clear();
            if (prevStatus.current !== 'authenticated') toast.show(t('merged', { n: local.length }), 'success');
          } catch {
            /* keep local copy, retry on next load */
          }
        }
      }
      try {
        const next = await store.ids();
        if (alive) setIds(next);
      } catch {
        if (alive) setIds([]);
      }
      if (alive) setReady(true);
      prevStatus.current = status;
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when auth status changes
  }, [status]);

  const toggle = useCallback(async (id: string) => {
    const on = ids.includes(id);
    setIds((cur) => (on ? cur.filter((x) => x !== id) : [...cur, id]));
    try {
      if (on) await store.remove(id);
      else await store.add(id);
      toast.show(on ? t('favOff') : t('favOn'), 'success');
    } catch {
      setIds((cur) => (on ? [...cur, id] : cur.filter((x) => x !== id)));
      toast.show(tErr('generic'), 'error');
    }
  }, [ids, store, t, tErr, toast]);

  const value = useMemo(() => ({ ids, ready, isFavorite: (id: string) => ids.includes(id), toggle, isGuest }), [ids, ready, toggle, isGuest]);
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside <FavoritesProvider>');
  return ctx;
}
