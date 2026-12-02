'use client';
import { useEffect, type ReactNode } from 'react';
import { useCompare } from '@/features/school-compare/application/compare-provider';

/** Sticky bottom dock: compare tray + detail CTA slot + mobile tab bar. Lifts the floating contacts when the tray shows. */
export function SiteDock({ tray, tabs }: { tray: ReactNode; tabs: ReactNode }) {
  const { items } = useCompare();
  useEffect(() => {
    document.body.classList.toggle('has-tray', items.length > 0);
    return () => document.body.classList.remove('has-tray');
  }, [items.length]);
  return (
    <div className="dock">
      {tray}
      <div id="dock-cta" />
      {tabs}
    </div>
  );
}
