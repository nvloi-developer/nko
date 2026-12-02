'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Check, Plus, Search, Share2, Trash2 } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { MAX_COMPARE_SCHOOLS, MIN_COMPARE_SCHOOLS } from '@/shared/constants/limits';
import { Button } from '@/shared/ui/button';
import { Switch } from '@/shared/ui/switch';
import { ErrorState } from '@/shared/ui/states';
import { useToast } from '@/shared/ui/toast';
import type { SchoolCard, SchoolCompareColumn } from '@/features/schools/domain/school.types';
import { schoolBrowserRepository } from '@/features/schools/infrastructure/school.browser-repository';
import { useCompare } from '../application/compare-provider';
import { compareHref } from '../application/compare-href';
import { CompareTable } from './compare-table';

/**
 * /so-sanh-truong — the URL (?schools=a,b,c) seeds the list (shared links work), then the compare store is the source of truth
 * and the URL follows it (replaceState, no reload).
 */
export function CompareView({ urlSlugs, initialColumns, quickAdd }: { urlSlugs: string[]; initialColumns: SchoolCompareColumn[]; quickAdd: SchoolCard[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const toast = useToast();
  const { items, ready, toggle, remove, clear, openPicker } = useCompare();
  const [onlyDiff, setOnlyDiff] = useState(false);
  const seeded = useRef(false);

  // Shared link → adopt its schools into the tray once.
  useEffect(() => {
    if (!ready || seeded.current) return;
    seeded.current = true;
    if (initialColumns.length >= MIN_COMPARE_SCHOOLS) {
      const fromUrl = initialColumns.map((c) => ({ id: c.school.id, slug: c.school.slug, name: c.school.name }));
      const same = fromUrl.length === items.length && fromUrl.every((s, i) => items[i]?.id === s.id);
      if (!same) { clear(); fromUrl.slice(0, MAX_COMPARE_SCHOOLS).forEach((s) => toggle(s)); }
    }
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const slugs = useMemo(() => (seeded.current || ready ? items.map((i) => i.slug) : urlSlugs), [items, ready, urlSlugs]);
  const key = slugs.join(',');
  useEffect(() => {
    if (!ready) return;
    window.history.replaceState(window.history.state, '', compareHref(items.map((i) => ({ slug: i.slug }))).replace(ROUTES.compare, window.location.pathname));
  }, [key, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const query = useQuery({
    queryKey: ['schools', 'compare', locale, key],
    queryFn: () => schoolBrowserRepository.compare(slugs, locale),
    enabled: slugs.length >= MIN_COMPARE_SCHOOLS,
    initialData: key === urlSlugs.join(',') && initialColumns.length ? initialColumns : undefined,
    placeholderData: (prev) => prev?.filter((c) => slugs.includes(c.school.slug)),
  });

  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast.show(t('toast.copied'), 'success'); } catch { /* ignore */ }
  };

  if (ready && items.length < MIN_COMPARE_SCHOOLS) {
    const quick = quickAdd.filter((s) => !items.some((i) => i.id === s.id)).slice(0, 4);
    return (
      <div className="wrap" style={{ padding: '30px 22px 60px' }}>
        <div className="card" style={{ padding: 28 }}>
          {items.length === 1 && (
            <div className="row" style={{ marginBottom: 18 }}><span className="badge b-brand">{t('schoolPicker.count', { n: 1 })}</span><span className="small muted">{t('compareTray.h1')}</span></div>
          )}
          <div className="grid g3 csteps">
            {([1, 2, 3] as const).map((i) => <div key={i} className="cstep"><div className="n">{i}</div><b>{t(`compare.st${i}t`)}</b><p className="small muted">{t(`compare.st${i}d`)}</p></div>)}
          </div>
          <div className="row wrapf mt24" style={{ justifyContent: 'center' }}>
            <Button onClick={openPicker}><Plus className="i" aria-hidden /> {t('compare.pick')}</Button>
            <Link href={ROUTES.schools} className="btn btn-out"><Search className="i" aria-hidden /> {t('favorites.go')}</Link>
          </div>
          <div className="mt24 center">
            <div className="xs muted bold" style={{ letterSpacing: 1, textTransform: 'uppercase' }}>{t('compare.quick')}</div>
            <div className="row wrapf mt8" style={{ justifyContent: 'center' }}>
              {quick.map((s) => <button key={s.id} type="button" className="chip" onClick={() => toggle({ id: s.id, slug: s.slug, name: s.name })}><Plus className="i" aria-hidden /> {s.name}</button>)}
              {items.map((s) => (
                <span key={s.id} className="chip on"><Check className="i" aria-hidden /> {s.name}
                  <button type="button" className="x" style={{ background: 'none', border: 0 }} aria-label={`${t('compare.remove')} ${s.name}`} onClick={() => remove(s.id)}>✕</button></span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const columns = query.data ?? [];
  return (
    <div className="wrap" style={{ padding: '22px 22px 60px' }}>
      <div className="row between wrapf cg-tools">
        <Switch checked={onlyDiff} onChange={setOnlyDiff} label={t('compare.diff')} />
        <div className="row wrapf" style={{ gap: 8 }}>
          {items.length < MAX_COMPARE_SCHOOLS && <Button size="xs" variant="outline" className="mobile-only" onClick={openPicker}><Plus className="i" aria-hidden /> {t('compare.addSlot')}</Button>}
          <Button size="xs" variant="outline" onClick={share}><Share2 className="i" aria-hidden /> {t('compare.share')}</Button>
          <Button size="xs" variant="outline" onClick={clear}><Trash2 className="i" aria-hidden /> {t('compare.clearAll')}</Button>
        </div>
      </div>
      {query.isError
        ? <ErrorState title={t('loadError.t')} description={t('loadError.d')} action={<Button variant="outline" size="sm" onClick={() => query.refetch()}>{t('loadError.retry')}</Button>} />
        : columns.length >= MIN_COMPARE_SCHOOLS
          ? <CompareTable columns={columns} onlyDiff={onlyDiff} onRemove={remove} onAdd={openPicker} />
          : <div className="card skel" style={{ height: 420 }} aria-busy />}
    </div>
  );
}
