'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import * as Tabs from '@radix-ui/react-tabs';
import { BackButton } from '@/features/site/ui/back-button';
import type { SchoolDetail } from '../../domain/school.types';
import { isDetailTab, tabCount, visibleTabs, type DetailTab } from '../../domain/school-detail';
import { DetailPanel } from './detail-panels';

const LABEL: Record<DetailTab, 'overview' | 'programs' | 'admission' | 'scholar' | 'dorm' | 'gallery' | 'location' | 'similar'> = {
  overview: 'overview', programs: 'programs', admission: 'admission', scholar: 'scholar', dorm: 'dorm', gallery: 'gallery', location: 'location', similar: 'similar',
};

/**
 * One shared frame: the sticky tab bar stays put, only the panel swaps (fade + 8px, 240ms). No anchor scrolling.
 * Active tab lives in ?tab= (replaceState → shareable, survives F5). Keyboard ←/→/Home/End via Radix Tabs.
 */
export function SchoolDetailTabs({ school }: { school: SchoolDetail }) {
  const t = useTranslations('schoolDetail');
  const search = useSearchParams();
  const tabs = visibleTabs(school);
  const fromUrl = search.get('tab');
  const [tab, setTab] = useState<DetailTab>(isDetailTab(fromUrl) && tabs.includes(fromUrl) ? fromUrl : 'overview');
  const cardRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState<{ left: number; width: number } | null>(null);

  const moveIndicator = useCallback((center: boolean) => {
    const list = listRef.current;
    const on = list?.querySelector<HTMLElement>('[data-state="active"]');
    if (!list || !on) return;
    setInd({ left: on.offsetLeft, width: on.offsetWidth });
    if (center) list.scrollTo({ left: on.offsetLeft - list.clientWidth / 2 + on.offsetWidth / 2, behavior: 'smooth' });
  }, []);

  useLayoutEffect(() => moveIndicator(false), [moveIndicator]);
  useEffect(() => {
    const onResize = () => moveIndicator(false);
    window.addEventListener('resize', onResize);
    document.fonts?.ready.then(onResize).catch(() => undefined);
    return () => window.removeEventListener('resize', onResize);
  }, [moveIndicator]);

  const change = (next: string) => {
    if (!isDetailTab(next) || next === tab) return;
    const card = cardRef.current, bar = barRef.current;
    if (card && bar) {
      const stickTop = parseFloat(getComputedStyle(bar).top) || 0;
      const cardTop = card.getBoundingClientRect().top;
      if (cardTop < stickTop) window.scrollBy({ top: cardTop - stickTop }); // panel starts right under the bar
    }
    setTab(next);
    const url = new URL(window.location.href);
    if (next === 'overview') url.searchParams.delete('tab'); else url.searchParams.set('tab', next);
    window.history.replaceState(window.history.state, '', url);
    requestAnimationFrame(() => moveIndicator(true));
  };

  return (
    <Tabs.Root value={tab} onValueChange={change} activationMode="automatic">
      <div className="card dtabs" ref={cardRef}>
        <div className="dtabbar" ref={barRef}>
          <BackButton variant="bar" />
          <Tabs.List className="dtablist" aria-label={t('tabsLabel')} ref={listRef}>
            {tabs.map((id) => {
              const c = tabCount(school, id);
              return (
                <Tabs.Trigger key={id} value={id} className={`dtab ${id === tab ? 'on' : ''}`}>
                  {t(LABEL[id])}{c ? <span className="n">{c}</span> : null}
                </Tabs.Trigger>
              );
            })}
            <span className="dtab-ind" style={ind ? { left: ind.left, width: ind.width } : { width: 0 }} aria-hidden />
          </Tabs.List>
        </div>
        {tabs.map((id) => (
          <Tabs.Content key={id} value={id} className="dpanel panel-in">
            <DetailPanel s={school} tab={id} />
          </Tabs.Content>
        ))}
      </div>
    </Tabs.Root>
  );
}
