'use client';
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { MessageCircle, Newspaper, Search } from 'lucide-react';
import { useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value';
import { useLeadDialog } from '@/features/leads/application/lead-dialog-provider';
import type { PostCard } from '../../domain/post.types';
import { postBrowserRepository } from '../../infrastructure/post.browser-repository';

/** Title search with instant suggestions; no result → ask an NKO consultant (lead). */
export function PostSearch() {
  const t = useTranslations('posts');
  const locale = useLocale();
  const router = useRouter();
  const lead = useLeadDialog();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<PostCard[] | null>(null);
  const term = useDebouncedValue(q.trim(), 220);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (term.length < 2) { setItems(null); return; }
    const ctrl = new AbortController();
    postBrowserRepository.suggest(term, locale, ctrl.signal).then(setItems).catch(() => undefined);
    return () => ctrl.abort();
  }, [term, locale]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const show = open && term.length >= 2 && items !== null;
  return (
    <div className="cn-search" ref={box}>
      <Search className="i" aria-hidden />
      <input className="inp" type="search" value={q} placeholder={t('searchPh')} aria-label={t('searchLabel')} autoComplete="off"
        onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); if (e.key === 'Enter' && items?.[0]) router.push(ROUTES.post(items[0].slug)); }} />
      {show && (
        <div className="cn-sugg" role="listbox" aria-label={t('searchLabel')}>
          {items.length
            ? items.map((p) => (
              <button key={p.id} type="button" role="option" aria-selected={false} onClick={() => router.push(ROUTES.post(p.slug))}>
                <Newspaper className="i" aria-hidden /><span>{p.title}</span><small>{p.category.name}</small>
              </button>
            ))
            : (
              <button type="button" onClick={() => { setOpen(false); lead.open({ source: 'BLOG_POST' }); }}>
                <MessageCircle className="i" aria-hidden /><span>{t('noResultAsk', { q: term })}</span>
              </button>
            )}
        </div>
      )}
    </div>
  );
}
