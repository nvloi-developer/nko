'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { AlertTriangle, Clock, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

// Building blocks of the "work list" layout (mockup v3): action banner, page tabs with counts,
// filter chips with counts, section head, quick search + advanced filters, bottom action toast.

export function ActionBanner({ text, action, tone = 'warn', onClick }: { text: ReactNode; action: string; tone?: 'warn' | 'bad'; onClick: () => void }) {
  const Icon = tone === 'bad' ? AlertTriangle : Clock;
  return (
    <button type="button" className={cn('abanner', tone === 'bad' && 'bad')} onClick={onClick}>
      <Icon className="i" aria-hidden /><span>{text}</span><span className="go">{action}</span>
    </button>
  );
}

export interface TabItem<K extends string> { key: K; label: string; count?: number }

export function PageTabs<K extends string>({ items, value, onChange, label }: { items: TabItem<K>[]; value: K; onChange: (k: K) => void; label: string }) {
  return (
    <div className="ptabs" role="tablist" aria-label={label}>
      {items.map((i) => (
        <a key={i.key} role="tab" tabIndex={0} aria-selected={value === i.key} className={value === i.key ? 'on' : undefined}
          onClick={() => onChange(i.key)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange(i.key); } }}>
          {i.label}{i.count !== undefined && <span className="tc">{i.count}</span>}
        </a>
      ))}
    </div>
  );
}

export interface ChipItem { key: string; label: string; count: number; tone?: 'hot' | 'warn' | 'ok' | 'mute' }

export function FilterChips({ items, value, onChange, label }: { items: ChipItem[]; value: string; onChange: (k: string) => void; label: string }) {
  return (
    <div className="fchips" role="toolbar" aria-label={label}>
      {items.map((c) => (
        <button key={c.key || 'all'} type="button" className={cn('fchip', value === c.key && 'on')} aria-pressed={value === c.key} onClick={() => onChange(c.key)}>
          {c.label}<span className={cn('cnt', c.tone)}>{c.count}</span>
        </button>
      ))}
    </div>
  );
}

export function SectionHead({ title, count, desc, right }: { title: ReactNode; count?: ReactNode; desc?: ReactNode; right?: ReactNode }) {
  return (
    <div className="sech">
      <div>
        <h2>{title}{count !== undefined && count !== '' && <span className="hcnt">{count}</span>}</h2>
        {desc && <p>{desc}</p>}
      </div>
      {right}
    </div>
  );
}

/** Quick search + "Lọc nâng cao" toggle; advanced fields render under it when open. */
export function SearchToolbar({ value, onChange, placeholder, advancedLabel, advanced, actions }: {
  value: string; onChange: (v: string) => void; placeholder: string; advancedLabel?: string; advanced?: ReactNode; actions?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="tbar">
        <input className="inp" type="search" placeholder={placeholder} aria-label={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
        {advanced && advancedLabel && (
          <button type="button" className={cn('btn btn-out btn-xs', open && 'on')} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <SlidersHorizontal className="i" aria-hidden /> {advancedLabel}
          </button>
        )}
        <span className="sp" />
        {actions}
      </div>
      {open && advanced && <div className="advf">{advanced}</div>}
    </>
  );
}

/** Bottom bar with a message and a link (e.g. "Đã tạo hồ sơ … · Mở hồ sơ"). Hides itself after 6 s. */
export function ActionToast({ message, linkLabel, href, onDone }: { message: string; linkLabel: string; href: string; onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t = setTimeout(() => done.current(), 6000);
    return () => clearTimeout(t);
  }, [message]);
  return <div className="toast2" role="status">{message} <Link href={href}>{linkLabel}</Link></div>;
}
