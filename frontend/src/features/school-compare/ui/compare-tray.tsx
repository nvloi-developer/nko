'use client';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, ChevronDown, ChevronUp, Columns3, Plus, Trash2, X } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { MAX_COMPARE_SCHOOLS, MIN_COMPARE_SCHOOLS } from '@/shared/constants/limits';
import { schoolInitials } from '@/shared/lib/format';
import { NARROW_QUERY, useMediaQuery } from '@/shared/hooks/use-media-query';
import { useCompare } from '../application/compare-provider';
import { compareHref } from '../application/compare-href';
import { trayHintKey } from '../domain/compare-list';

const TRAY_PAGES = (p: string) => p === ROUTES.home || p === ROUTES.schools || p === ROUTES.favorites || p.startsWith(`${ROUTES.schools}/`);

/** Bottom compare tray (mockup "Tìm trường — khay"): 3 slots, state-aware hint, ready pulse, shake when full, minimise to a pill. */
export function CompareTray() {
  const t = useTranslations('compareTray');
  const tc = useTranslations('compare');
  const pathname = usePathname();
  const { items, ready, remove, clear, minimized, setMinimized, shakeKey, openPicker } = useCompare();
  const narrow = useMediaQuery(NARROW_QUERY);
  const isDetail = pathname.startsWith(`${ROUTES.schools}/`);
  const [openedOnDetail, setOpenedOnDetail] = useState(false);
  const [shake, setShake] = useState(false);
  const shown = useRef(false);
  const [enter, setEnter] = useState(false);

  const visible = ready && items.length > 0 && TRAY_PAGES(pathname);
  useEffect(() => {
    if (visible && !shown.current) { setEnter(true); shown.current = true; }
    if (!visible) shown.current = false;
  }, [visible]);
  useEffect(() => {
    if (!shakeKey) return;
    setShake(true);
    const id = setTimeout(() => setShake(false), 460);
    return () => clearTimeout(id);
  }, [shakeKey]);
  useEffect(() => setOpenedOnDetail(false), [pathname]);

  if (!visible) return null;
  const n = items.length;

  if (minimized || (isDetail && narrow && !openedOnDetail)) {
    return (
      <button type="button" className={`tray-mini ${enter ? 'enter' : ''}`} onClick={() => { setMinimized(false); setOpenedOnDetail(true); }}>
        <Columns3 className="i" aria-hidden /> {t('title')} <b>{n}/{MAX_COMPARE_SCHOOLS}</b><ChevronUp className="i" aria-hidden />
      </button>
    );
  }

  return (
    <section className={`tray ${enter ? 'enter' : ''} ${shake ? 'shake' : ''}`} aria-label={t('title')}>
      <div className="wrap">
        <div className="tray-head">
          <b><Columns3 className="i" aria-hidden /> {t('title')} <span className="badge b-brand">{n}/{MAX_COMPARE_SCHOOLS}</span></b>
          <span className="xs muted" aria-live="polite">{t(trayHintKey(n))}</span>
        </div>
        <div className="tray-slots">
          {Array.from({ length: MAX_COMPARE_SCHOOLS }, (_, i) => items[i]).map((s, i) =>
            s ? (
              <div key={s.id} className="slot filled">
                <span className="lg">{schoolInitials(s.name)}</span>
                <span className="nm">{s.name}</span>
                <button type="button" className="x" title={tc('remove')} aria-label={`${tc('remove')} ${s.name}`} onClick={() => remove(s.id)}><X className="i" aria-hidden /></button>
              </div>
            ) : (
              <button key={`e${i}`} type="button" className="slot empty" onClick={openPicker}><Plus className="i" aria-hidden /><span className="nm">{tc('addSlot')}</span></button>
            ),
          )}
        </div>
        <div className="tray-acts">
          {n >= MIN_COMPARE_SCHOOLS ? (
            <Link href={compareHref(items)} className="btn btn-sm btn-primary ready">{t('go')} <ArrowRight className="i" aria-hidden /></Link>
          ) : (
            <button type="button" className="btn btn-sm btn-primary" disabled>{t('go')} <ArrowRight className="i" aria-hidden /></button>
          )}
          <button type="button" className="icon-btn" title={t('clear')} aria-label={t('clear')} onClick={clear}><Trash2 className="i" aria-hidden /></button>
          <button type="button" className="icon-btn" title={t('min')} aria-label={t('min')} onClick={() => { setMinimized(true); setOpenedOnDetail(false); }}><ChevronDown className="i" aria-hidden /></button>
        </div>
      </div>
    </section>
  );
}
