'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useToast } from '@/shared/ui/toast';
import { browserStorage } from '@/shared/lib/storage';
import { STORAGE_KEYS } from '@/shared/constants/storage-keys';
import { schoolBrowserRepository } from '@/features/schools/infrastructure/school.browser-repository';
import { applyRefreshedNames, sanitizeCompare, toggleCompare, type CompareItem } from '../domain/compare-list';

interface CompareValue {
  items: CompareItem[];
  ready: boolean;
  has: (id: string) => boolean;
  toggle: (item: CompareItem) => void;
  remove: (id: string) => void;
  clear: () => void;
  /** Replace the whole list at once (shared compare link). */
  replace: (list: CompareItem[]) => void;
  /** increments when the user tries a 4th school → tray shakes */
  shakeKey: number;
  minimized: boolean;
  setMinimized: (v: boolean) => void;
  pickerOpen: boolean;
  openPicker: () => void;
  closePicker: () => void;
}

const CompareContext = createContext<CompareValue | null>(null);

/** Compare list in React context + localStorage (no state library). Read after hydration to avoid SSR mismatch. */
export function CompareProvider({ children }: { children: ReactNode }) {
  const t = useTranslations('compareTray');
  const toast = useToast();
  const locale = useLocale();
  const [items, setItems] = useState<CompareItem[]>([]);
  const [ready, setReady] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [minimized, setMinimized] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    setItems(sanitizeCompare(browserStorage.get(STORAGE_KEYS.compare, [])));
    setReady(true);
  }, []);

  // Display names follow the current language.
  useEffect(() => {
    if (!ready || !items.length) return;
    let alive = true;
    const asked = new Set(items.map((i) => i.id));
    schoolBrowserRepository.cards([...asked], locale).then((cards) => {
      if (!alive) return;
      setItems((cur) => {
        const next = applyRefreshedNames(cur, asked, cards);
        browserStorage.set(STORAGE_KEYS.compare, next);
        return next;
      });
    }).catch(() => undefined);
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh on locale change / first load only
  }, [locale, ready]);

  const persist = (next: CompareItem[]) => { setItems(next); browserStorage.set(STORAGE_KEYS.compare, next); };

  const toggle = useCallback((item: CompareItem) => {
    const r = toggleCompare(items, item);
    if (r.outcome === 'full') {
      setShakeKey((k) => k + 1);
      setMinimized(false);
      toast.show(t('full'));
      return;
    }
    persist(r.list);
    if (r.outcome === 'added') setMinimized(false);
  }, [items, t, toast]);

  const value = useMemo<CompareValue>(() => ({
    items, ready, shakeKey, minimized, setMinimized, pickerOpen,
    has: (id) => items.some((i) => i.id === id),
    toggle,
    remove: (id) => persist(items.filter((i) => i.id !== id)),
    clear: () => persist([]),
    replace: (list) => persist(sanitizeCompare(list)),
    openPicker: () => setPickerOpen(true),
    closePicker: () => setPickerOpen(false),
  }), [items, ready, shakeKey, minimized, pickerOpen, toggle]);

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare(): CompareValue {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside <CompareProvider>');
  return ctx;
}
