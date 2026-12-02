'use client';
import { Button } from '@/shared/ui/button';

export const HOME_LEAD_ID = 'lead';

/** The lead form is already on the page → scroll to it, flash and focus the first field (no duplicate dialog). */
export function HeroConsultButton({ label }: { label: string }) {
  const go = () => {
    const el = document.getElementById(HOME_LEAD_ID);
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
    const input = el.querySelector<HTMLElement>('input,select');
    setTimeout(() => input?.focus({ preventScroll: true }), 350);
  };
  return <Button onClick={go}>{label}</Button>;
}
