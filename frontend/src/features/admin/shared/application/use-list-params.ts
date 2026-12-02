'use client';
import { useCallback, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/**
 * List filters + page kept in the URL (nko-cms-admin §4): shareable, survives refresh and Back.
 * Any filter change resets to page 1.
 */
export function useListParams<K extends string>(keys: readonly K[]) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const params = useMemo(() => Object.fromEntries(keys.map((k) => [k, sp.get(k) ?? ''])) as Record<K, string>, [sp, keys]);
  const page = Math.max(1, Number(sp.get('page')) || 1);

  const write = useCallback((next: URLSearchParams) => {
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [router, pathname]);

  const set = useCallback((patch: Partial<Record<K, string>>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch) as [K, string | undefined][]) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete('page');
    write(next);
  }, [sp, write]);

  const setPage = useCallback((n: number) => {
    const next = new URLSearchParams(sp.toString());
    if (n > 1) next.set('page', String(n));
    else next.delete('page');
    write(next);
  }, [sp, write]);

  const clear = useCallback(() => write(new URLSearchParams()), [write]);
  const active = keys.some((k) => params[k]);
  return { params, page, set, setPage, clear, active };
}
