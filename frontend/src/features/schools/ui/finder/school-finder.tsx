'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Filter, Search } from 'lucide-react';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { KEYWORD_DEBOUNCE_MS, SEARCH_TRACK_DEBOUNCE_MS } from '@/shared/constants/limits';
import { SCHOOL_SORTS, type SchoolSort } from '@/shared/constants/enums';
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value';
import { Button } from '@/shared/ui/button';
import { Sheet } from '@/shared/ui/sheet';
import { Pagination } from '@/shared/ui/pagination';
import { EmptyState, ErrorState } from '@/shared/ui/states';
import { trackEvent } from '@/features/analytics/application/track-event';
import { CompareCoach } from '@/features/school-compare/ui/compare-coach';
import type { SchoolCard as Model, SchoolFilterOptions, SchoolSearchResult } from '../../domain/school.types';
import { clearFilters, countActiveFilters, isDefaultState, parseFilters, toSearchParams, toggleValue, type FilterGroupKey, type SchoolFilters } from '../../domain/school-filters';
import { useSchoolSearch } from '../../application/use-school-search';
import { SchoolCard, SchoolCardSkeleton } from '../school-card';
import { FilterPanel } from './filter-panel';
import { useFilterGroups } from './filter-labels';

export interface SchoolFinderProps {
  options: SchoolFilterOptions;
  featured: Model[];
  initial?: { key: string; data: SchoolSearchResult };
}

/** /truong-nganh — URL is the state (filters, sort, page); back/forward restores everything (nko-frontend §5). */
export function SchoolFinder({ options, featured, initial }: SchoolFinderProps) {
  const t = useTranslations('schoolFinder');
  const te = useTranslations('enums');
  const tc = useTranslations('common');
  const tl = useTranslations('loadError');
  const tAll = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = useMemo(() => parseFilters(params), [params]);
  const groups = useFilterGroups(options);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [keyword, setKeyword] = useState(filters.keyword);
  const debouncedKeyword = useDebouncedValue(keyword, KEYWORD_DEBOUNCE_MS);
  const topRef = useRef<HTMLDivElement>(null);

  const apply = useCallback((next: SchoolFilters, opts: { scroll?: boolean } = {}) => {
    const qs = toSearchParams(next).toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    if (opts.scroll) topRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [router, pathname]);

  // keyword → URL (debounced 300ms); keep the box in sync when the URL changes (back button, chips).
  useEffect(() => { if (debouncedKeyword.trim() !== filters.keyword) apply({ ...filters, keyword: debouncedKeyword, page: 1 }); }, [debouncedKeyword]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setKeyword((k) => (k.trim() === filters.keyword ? k : filters.keyword)); }, [filters.keyword]);

  const isDefault = isDefaultState(filters);
  const query = useSchoolSearch(filters, initial);
  const nSel = countActiveFilters(filters);
  const result = query.data;
  const list = isDefault ? featured : (result?.items ?? []);
  const total = isDefault ? featured.length : (result?.total ?? 0);
  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;

  // SCHOOL_SEARCH once results settle (debounced so typing does not log every key).
  const searchKey = toSearchParams({ ...filters, page: 1 }).toString();
  const debouncedSearch = useDebouncedValue(query.isSuccess && !query.isPlaceholderData && !isDefault ? `${searchKey}|${total}` : '', SEARCH_TRACK_DEBOUNCE_MS);
  useEffect(() => {
    if (!debouncedSearch) return;
    const { page: _p, ...criteria } = filters;
    trackEvent('SCHOOL_SEARCH', { locale, metadata: { ...criteria, resultCount: total } });
  }, [debouncedSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  const onOpen = (s: Model) => { if (!isDefault) trackEvent('SCHOOL_SEARCH_CLICK', { locale, schoolId: s.id }); };
  const toggle = (g: FilterGroupKey, v: string | number) => apply(toggleValue(filters, g, v as never));
  const clear = () => { setKeyword(''); apply(clearFilters(filters)); };

  const sortSelect = (extra?: React.CSSProperties) => (
    <select className="sel" style={extra} value={filters.sort} disabled={isDefault} title={isDefault ? t('sortDisabled') : undefined} aria-label={t('sort')}
      onChange={(e) => apply({ ...filters, sort: e.target.value as SchoolSort, page: 1 })}>
      {SCHOOL_SORTS.map((s) => <option key={s} value={s}>{te(`sort.${s}`)}</option>)}
    </select>
  );

  const chips = [
    ...(filters.keyword ? [{ k: 'kw', group: t('keyword'), label: `“${filters.keyword}”`, onRemove: () => { setKeyword(''); apply({ ...filters, keyword: '', page: 1 }); } }] : []),
    ...groups.flatMap((g) => (filters[g.key] as (string | number)[]).map((v) => ({
      k: `${g.key}-${v}`, group: g.title, label: g.options.find((o) => o.value === v)?.label ?? String(v), onRemove: () => toggle(g.key, v),
    }))),
  ];

  let body: React.ReactNode;
  if (!isDefault && query.isPending) body = <div className="grid g3">{Array.from({ length: 6 }, (_, i) => <SchoolCardSkeleton key={i} />)}</div>;
  else if (!isDefault && query.isError) body = <ErrorState title={tl('t')} description={tl('d')} action={<Button variant="outline" size="sm" onClick={() => query.refetch()}>{tl('retry')}</Button>} />;
  else if (!list.length) body = <EmptyState icon={<Search className="i" />} title={t('emptyT')} description={t('emptyD')} action={<Button variant="outline" size="sm" onClick={clear}>{t('clear')}</Button>} />;
  else body = (
    <>
      <div className="grid g3" aria-busy={query.isFetching || undefined} style={{ opacity: query.isPlaceholderData ? 0.6 : 1, transition: 'opacity .18s' }}>
        {list.map((s, i) => <SchoolCard key={s.id} school={s} onOpen={onOpen} priority={i < 3} />)}
      </div>
      {!isDefault && (
        <Pagination page={filters.page} totalPages={totalPages} onChange={(p) => apply({ ...filters, page: p }, { scroll: true })}
          labels={{ nav: t('pagination'), prev: t('prev'), next: t('next'), page: (n) => `${t('page')} ${n}` }} />
      )}
    </>
  );

  return (
    <>
      <div className="phead">
        <div className="wrap">
          <nav className="crumb" aria-label="breadcrumb"><Link href={ROUTES.home}>{tAll('nav.home')}</Link> / <span>{t('crumb')}</span></nav>
          <h1>{t('title')}</h1>
          <p className="lead">{t('lead')}</p>
          <form className="searchbar" role="search" onSubmit={(e) => { e.preventDefault(); apply({ ...filters, keyword, page: 1 }); }}>
            <Search className="i" aria-hidden />
            <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder={t('keyword')} aria-label={t('keyword')} maxLength={100} />
            <Button type="submit" size="sm">{tc('search')}</Button>
          </form>
        </div>
      </div>
      <div className="wrap finder" ref={topRef} style={{ scrollMarginTop: 96 }}>
        <aside className="card fpanel desk" aria-label={t('filters')}>
          <div className="fh">
            <b className="row" style={{ color: 'var(--heading)', gap: 6 }}><Filter className="i" aria-hidden />{t('filters')}{nSel ? ` (${nSel})` : ''}</b>
            {nSel > 0 && <button type="button" className="small bold" style={{ color: 'var(--brand-ink)', background: 'none', border: 0 }} onClick={clear}>{t('clear')}</button>}
          </div>
          <FilterPanel groups={groups} filters={filters} onToggle={toggle} />
        </aside>
        <div>
          <div className="row mobile-only" style={{ gap: 8, marginBottom: 12 }}>
            <Button variant="outline" size="sm" style={{ flex: 1 }} onClick={() => setSheetOpen(true)}><Filter className="i" aria-hidden />{t('mobileFilter')}{nSel ? ` (${nSel})` : ''}</Button>
            {sortSelect({ flex: 1, minWidth: 0 })}
          </div>
          <div className="toolbar">
            <div>
              <h2 style={{ fontSize: 20, color: 'var(--heading)' }} aria-live="polite">{isDefault ? t('featuredT') : t('results', { n: total })}</h2>
              {isDefault && <p className="small muted">{t('featuredD')}</p>}
            </div>
            <div className="row hide-m"><span className="small muted">{t('sort')}</span>{sortSelect()}</div>
          </div>
          <CompareCoach />
          {chips.length > 0 && (
            <div className="chips">
              {chips.map((c) => (
                <span key={c.k} className="chip on"><span className="muted xs">{c.group}:</span> {c.label}
                  <button type="button" className="x" style={{ background: 'none', border: 0 }} aria-label={`${tc('clear')} ${c.label}`} onClick={c.onRemove}>✕</button></span>
              ))}
              <button type="button" className="small bold" style={{ color: 'var(--brand-ink)', alignSelf: 'center', background: 'none', border: 0 }} onClick={clear}>{t('clear')}</button>
            </div>
          )}
          {!chips.length && <div style={{ height: 12 }} />}
          {body}
        </div>
      </div>
      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title={<><Filter className="i" aria-hidden /> {t('filters')}</>}
        closeLabel={tc('close')}
        footer={<><Button variant="outline" onClick={clear}>{t('clear')}</Button><Button style={{ flex: 1 }} onClick={() => setSheetOpen(false)}>{t('apply', { n: total })}</Button></>}
      >
        <FilterPanel groups={groups} filters={filters} onToggle={toggle} />
      </Sheet>
    </>
  );
}
