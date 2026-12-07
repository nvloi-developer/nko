'use client';
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, Columns3, Plus, Search } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import { Dialog } from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { ROUTES } from '@/shared/constants/routes';
import { KEYWORD_DEBOUNCE_MS, MAX_COMPARE_SCHOOLS, MIN_COMPARE_SCHOOLS } from '@/shared/constants/limits';
import { LOCALE_INTL, type Locale } from '@/shared/config/i18n';
import { formatKrw, schoolInitials } from '@/shared/lib/format';
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value';
import { useFavorites } from '@/features/favorites/application/favorites-provider';
import type { SchoolCard } from '@/features/schools/domain/school.types';
import { schoolBrowserRepository } from '@/features/schools/infrastructure/school.browser-repository';
import { useCompare } from '../application/compare-provider';
import { compareHref } from '../application/compare-href';

/** Pick schools to compare without leaving the page; favorites listed first (mockup "Chọn trường để so sánh"). */
export function SchoolPicker() {
  const t = useTranslations('schoolPicker');
  const tAll = useTranslations();
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const { items, has, toggle, pickerOpen, closePicker } = useCompare();
  const { ids: favIds } = useFavorites();
  const [q, setQ] = useState('');
  const keyword = useDebouncedValue(q, KEYWORD_DEBOUNCE_MS);
  const [list, setList] = useState<SchoolCard[] | null>(null);

  useEffect(() => {
    if (!pickerOpen) return;
    const ac = new AbortController();
    schoolBrowserRepository.pickerList(keyword, locale, ac.signal).then(setList).catch(() => !ac.signal.aborted && setList([]));
    return () => ac.abort();
  }, [keyword, locale, pickerOpen]);

  const favs = (list ?? []).filter((s) => favIds.includes(s.id));
  const rest = (list ?? []).filter((s) => !favIds.includes(s.id));
  const full = items.length >= MAX_COMPARE_SCHOOLS;
  const intl = LOCALE_INTL[locale];

  const row = (s: SchoolCard) => {
    const on = has(s.id);
    return (
      <div key={s.id} className={`pick-row ${on ? 'on' : ''}`}>
        <span className="lg">{schoolInitials(s.name)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <b>{s.name}</b>
          <div className="xs muted">{s.region.name}{s.topTier ? ` · ${tAll(`enums.topTier.${s.topTier}`)}` : ''}{s.minTuitionKrw != null ? ` · ${tAll('schoolCard.from')} ${formatKrw(s.minTuitionKrw, intl)}` : ''}</div>
        </div>
        <Button size="xs" variant={on ? 'primary' : 'outline'} disabled={!on && full} aria-pressed={on} onClick={() => toggle({ id: s.id, slug: s.slug, name: s.name })}>
          {on ? <Check className="i" aria-hidden /> : <Plus className="i" aria-hidden />} {on ? t('added') : t('add')}
        </Button>
      </div>
    );
  };

  return (
    <Dialog
      open={pickerOpen}
      onOpenChange={(v) => { if (!v) { closePicker(); setQ(''); } }}
      title={<span className="row" style={{ gap: 8 }}><Columns3 className="i" aria-hidden />{t('t')}</span>}
      description={t('t')}
      closeLabel={tAll('common.close')}
      bodyClassName="pick-body"
      footer={
        <div className="row between" style={{ width: '100%' }}>
          <span className="small bold" aria-live="polite">{t('count', { n: items.length })}</span>
          <div className="row">
            <Button size="sm" variant="outline" onClick={closePicker}>{t('done')}</Button>
            {pathname !== ROUTES.compare && (items.length >= MIN_COMPARE_SCHOOLS
              ? <Button size="sm" asChild><Link href={compareHref(items)} onClick={closePicker}>{tAll('compareTray.go')}</Link></Button>
              : <Button size="sm" disabled>{tAll('compareTray.go')}</Button>)}
          </div>
        </div>
      }
    >
      <div className="searchbar" style={{ margin: 0, boxShadow: 'none' }}>
        <Search className="i" aria-hidden />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('ph')} aria-label={t('ph')} />
      </div>
      <div className="pick-list" style={{ padding: '0 0 8px', marginTop: 8 }}>
        {list === null && <p className="muted center small" style={{ padding: 20 }}>{tAll('common.loading')}</p>}
        {favs.length > 0 && (<><div className="pick-g">⭐ {t('favs')}</div>{favs.map(row)}</>)}
        {rest.length > 0 && (<><div className="pick-g">{t('all')}</div>{rest.map(row)}</>)}
        {list !== null && !list.length && <p className="muted center small" style={{ padding: 20 }}>{tAll('schoolFinder.emptyT')}</p>}
      </div>
    </Dialog>
  );
}
