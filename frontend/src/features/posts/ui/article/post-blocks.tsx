'use client';
/* eslint-disable @next/next/no-img-element -- CMS images inside articles (any size, Supabase Storage) */
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { STORAGE_KEYS } from '@/shared/constants/storage-keys';
import { browserStorage } from '@/shared/lib/storage';
import { useArticleLead } from './article-context';
import { SchoolCard } from '@/features/schools/ui/school-card';
import type { SchoolCard as SchoolCardModel } from '@/features/schools/domain/school.types';
import { daysUntil, vndMillions } from '../../domain/post-display';

/** Reader ticks items; kept in this browser ("lần sau mở lại vẫn còn"). */
export function ChecklistBlock({ storageKey, title, items }: { storageKey: string; title: string; items: { label: string; hint?: string }[] }) {
  const t = useTranslations('posts');
  const [done, setDone] = useState<boolean[]>([]);
  useEffect(() => {
    const all = browserStorage.get<Record<string, boolean[]>>(STORAGE_KEYS.postChecklists, {});
    setDone(all?.[storageKey] ?? []);
  }, [storageKey]);
  const set = (i: number, v: boolean) => {
    const next = items.map((_, k) => (k === i ? v : !!done[k]));
    setDone(next);
    const all = browserStorage.get<Record<string, boolean[]>>(STORAGE_KEYS.postChecklists, {}) ?? {};
    browserStorage.set(STORAGE_KEYS.postChecklists, { ...all, [storageKey]: next });
  };
  const n = items.filter((_, i) => done[i]).length;
  return (
    <div className="ckl">
      <div className="hd"><b>{title || t('checklist')}</b><span className="small">{t('checkDone', { n, total: items.length })}</span></div>
      <div className="meter"><i style={{ width: `${items.length ? (n / items.length) * 100 : 0}%` }} /></div>
      {items.map((it, i) => (
        <label key={i} className={done[i] ? 'done' : undefined}>
          <input type="checkbox" checked={!!done[i]} onChange={(e) => set(i, e.target.checked)} />
          <span>{it.label}{it.hint && <small>{it.hint}</small>}</span>
        </label>
      ))}
    </div>
  );
}

const krw = (n: number) => `${n.toLocaleString('vi-VN')} ₩`;

/** ₩ amounts show "≈ N triệu ₫" on hover/focus (reference rate). */
export function CostBlock({ title, note, rows }: { title: string; note: string; rows: { label: string; krw: number }[] }) {
  const t = useTranslations('posts');
  const total = rows.reduce((a, r) => a + (Number(r.krw) || 0), 0);
  const Amount = ({ v }: { v: number }) => <span className="krw" tabIndex={0} data-vnd={t('vnd', { n: vndMillions(v) })}>{krw(v)}</span>;
  return (
    <div>
      {title && <p><b style={{ color: 'var(--heading)' }}>{title}</b></p>}
      <div className="tscr">
        <table className="costt">
          <thead><tr><th>{t('costItem')}</th><th style={{ textAlign: 'right' }}>{t('costAmount')}</th></tr></thead>
          <tbody>
            {rows.map((r, i) => <tr key={i}><td>{r.label}</td><td className="n"><Amount v={r.krw} /></td></tr>)}
            {rows.length > 1 && <tr className="tot"><td>{t('costTotal')}</td><td className="n"><Amount v={total} /></td></tr>}
          </tbody>
        </table>
      </div>
      <p className="small muted">{note ? `${note}. ` : ''}{t('rateNote')}</p>
    </div>
  );
}

export function SchoolsBlock({ schools }: { schools: SchoolCardModel[] }) {
  return <div className="inline-schools">{schools.map((s) => <SchoolCard key={s.id} school={s} />)}</div>;
}

/** Countdown to the deadline, computed in the reader's browser (pages are cached). */
export function ScholarshipBlock({ title, benefit, deadline, url }: { title: string; benefit: string; deadline: string; url: string }) {
  const t = useTranslations('posts');
  const askLead = useArticleLead();
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => { setDays(daysUntil(deadline)); }, [deadline]);
  const [y, m, d] = deadline.split('-');
  return (
    <div className="schol-c">
      {deadline && <div className="cd"><b>{days ?? '–'}</b><small>{t('daysLeft')}</small></div>}
      <div className="grow">
        <b style={{ color: 'var(--heading)' }}>{title}</b>
        <div className="small muted">{[benefit, deadline ? t('deadline', { date: `${d}/${m}/${y}` }) : ''].filter(Boolean).join(' · ')}</div>
      </div>
      {url
        ? <a className="btn btn-out btn-sm" href={url} target={url.startsWith('/') ? undefined : '_blank'} rel="noopener noreferrer">{t('scholDetails')}</a>
        : <button type="button" className="btn btn-out btn-sm" onClick={() => askLead()}>{t('scholAsk')}</button>}
    </div>
  );
}

/** Image with caption; tap to enlarge. */
export function ImageBlock({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  const t = useTranslations('posts');
  const [big, setBig] = useState(false);
  return (
    <figure>
      <button type="button" onClick={() => setBig(true)} aria-label={t('zoom')} style={{ display: 'block', width: '100%', padding: 0, border: 0, background: 'none' }}>
        <img src={src} alt={alt} loading="lazy" decoding="async" />
      </button>
      {caption && <figcaption>{caption}</figcaption>}
      {big && <div className="lightbox2" role="dialog" aria-label={t('zoom')} onClick={() => setBig(false)}><img src={src} alt={alt} /></div>}
    </figure>
  );
}
