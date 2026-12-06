'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { STORAGE_KEYS } from '@/shared/constants/storage-keys';
import { browserStorage } from '@/shared/lib/storage';
import { useToast } from '@/shared/ui/toast';
import { useAuth } from '@/features/auth/application/auth-provider';

interface SavedPostsValue {
  ids: string[];
  isSaved: (id: string) => boolean;
  toggle: (id: string) => Promise<void>;
  isGuest: boolean;
}

const Ctx = createContext<SavedPostsValue | null>(null);
const localIds = (): string[] => {
  const v = browserStorage.get<unknown>(STORAGE_KEYS.savedPosts, []);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
};

/** "Lưu bài": guests keep ids in the browser; after sign-in they move to the account (Tài khoản → Đã lưu). */
export function SavedPostsProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const t = useTranslations('posts');
  const tErr = useTranslations('errors');
  const toast = useToast();
  const [ids, setIds] = useState<string[]>([]);
  const isGuest = status !== 'authenticated';

  useEffect(() => {
    if (status === 'loading') return;
    let alive = true;
    (async () => {
      if (status !== 'authenticated') { if (alive) setIds(localIds()); return; }
      const local = localIds();
      try {
        for (const id of local) await browserApi<void>(API_ROUTES.public.savedPost(id), { method: 'PUT' }).catch(() => undefined);
        if (local.length) browserStorage.set(STORAGE_KEYS.savedPosts, null);
        const r = await browserApi<string[]>(API_ROUTES.public.savedPostIds);
        if (alive) setIds(r.data);
      } catch {
        if (alive) setIds(local);
      }
    })();
    return () => { alive = false; };
  }, [status]);

  const toggle = useCallback(async (id: string) => {
    const on = ids.includes(id);
    const next = on ? ids.filter((x) => x !== id) : [...ids, id];
    setIds(next);
    try {
      if (isGuest) browserStorage.set(STORAGE_KEYS.savedPosts, next);
      else await browserApi<void>(API_ROUTES.public.savedPost(id), { method: on ? 'DELETE' : 'PUT' });
      toast.show(on ? t('unsaved') : isGuest ? t('savedGuest') : t('saved'), 'success');
    } catch {
      setIds(ids);
      toast.show(tErr('generic'), 'error');
    }
  }, [ids, isGuest, t, tErr, toast]);

  const value = useMemo(() => ({ ids, isSaved: (id: string) => ids.includes(id), toggle, isGuest }), [ids, toggle, isGuest]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSavedPosts(): SavedPostsValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSavedPosts must be used inside <SavedPostsProvider>');
  return v;
}
