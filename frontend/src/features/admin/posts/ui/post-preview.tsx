'use client';
/* eslint-disable @next/next/no-img-element -- article images from Supabase Storage */
import { Fragment, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Zap } from 'lucide-react';
import { formatNumber } from '@/shared/lib/format';
import type { DocNode } from '@/features/posts/domain/post.types';

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

/**
 * Read-only preview of an article body for the review screen. Same markup and classes as the website
 * renderer (post-body.tsx), with the interactive parts shown in their resting state.
 */
export function PostPreview({ title, category, author, minutes, quickAnswers, body, schoolName }: {
  title: string; category: string; author: string; minutes: number; quickAnswers: string[]; body: DocNode; schoolName: (id: string) => string;
}) {
  const t = useTranslations('admin.posts.previewNs');
  const inline = (nodes?: DocNode[]): ReactNode[] => (nodes ?? []).map((n, i) => {
    if (n.type === 'hardBreak') return <br key={i} />;
    let out: ReactNode = n.text ?? '';
    for (const m of n.marks ?? []) {
      if (m.type === 'bold') out = <strong>{out}</strong>;
      else if (m.type === 'italic') out = <em>{out}</em>;
      else if (m.type === 'link') out = <a className="ilink" href={str(m.attrs?.href)} target="_blank" rel="noopener noreferrer">{out}</a>;
    }
    return <Fragment key={i}>{out}</Fragment>;
  });
  const block = (n: DocNode, key: number): ReactNode => {
    const a = n.attrs ?? {};
    const kids = () => (n.content ?? []).map(block);
    switch (n.type) {
      case 'paragraph': return <p key={key}>{inline(n.content)}</p>;
      case 'heading': return Number(a.level) === 3 ? <h3 key={key}>{inline(n.content)}</h3> : <h2 key={key}>{inline(n.content)}</h2>;
      case 'bulletList': return <ul key={key}>{kids()}</ul>;
      case 'orderedList': return <ol key={key}>{kids()}</ol>;
      case 'listItem': return <li key={key}>{(n.content ?? []).map((x, i) => (x.type === 'paragraph' ? <Fragment key={i}>{inline(x.content)}</Fragment> : block(x, i)))}</li>;
      case 'blockquote': return <blockquote key={key}>{kids()}</blockquote>;
      case 'horizontalRule': return <hr key={key} />;
      case 'table': return <div key={key} className="tscr"><table><tbody>{kids()}</tbody></table></div>;
      case 'tableRow': return <tr key={key}>{kids()}</tr>;
      case 'tableHeader': return <th key={key}>{kids()}</th>;
      case 'tableCell': return <td key={key}>{kids()}</td>;
      case 'image': return <figure key={key}><img src={str(a.src)} alt={str(a.alt)} />{str(a.caption) && <figcaption className="cap">{str(a.caption)}</figcaption>}</figure>;
      case 'youtube': return <div key={key} className="yt"><img src={`https://i.ytimg.com/vi/${encodeURIComponent(str(a.videoId))}/hqdefault.jpg`} alt="YouTube" style={{ width: '100%' }} /></div>;
      case 'nkoTip': return <div key={key} className="callout"><div className="k"><Zap className="i" aria-hidden /> {t('tip')}</div>{str(a.text)}</div>;
      case 'nkoChecklist': {
        const items = list<{ label: string; hint?: string }>(a.items);
        return (
          <div key={key} className="ckl">
            <div className="hd"><b>{str(a.title) || t('checklist')}</b><span className="small">0/{items.length}</span></div>
            <div className="meter"><i style={{ width: 0 }} /></div>
            {items.map((it, i) => <label key={i}><input type="checkbox" disabled /><span>{it.label}{it.hint && <small>{it.hint}</small>}</span></label>)}
          </div>
        );
      }
      case 'nkoCost': {
        const rows = list<{ label: string; krw: number }>(a.rows);
        const total = rows.reduce((s, r) => s + (Number(r.krw) || 0), 0);
        return (
          <Fragment key={key}>
            {str(a.title) && <h3>{str(a.title)}</h3>}
            <div className="tscr"><table className="costt"><tbody>
              {rows.map((r, i) => <tr key={i}><td>{r.label}</td><td className="n">₩{formatNumber(r.krw, 'vi-VN')}</td></tr>)}
              <tr className="tot"><td>{t('total')}</td><td className="n">₩{formatNumber(total, 'vi-VN')}</td></tr>
            </tbody></table></div>
            {str(a.note) && <p className="small muted">{str(a.note)}</p>}
          </Fragment>
        );
      }
      case 'nkoSchools': return <div key={key} className="note-in">{t('schools')}: {list<string>(a.schoolIds).map(schoolName).join(', ')}</div>;
      case 'nkoScholarship':
        return (
          <div key={key} className="schol-c">
            <div className="grow"><b style={{ color: 'var(--heading)' }}>{str(a.title)}</b><div className="small muted">{[str(a.benefit), str(a.deadline) && t('deadline', { d: str(a.deadline) })].filter(Boolean).join(' · ')}</div></div>
          </div>
        );
      case 'nkoFaq': return <div key={key} className="faq">{list<{ q: string; a: string }>(a.items).map((it, i) => <details key={i}><summary>{it.q}</summary><p>{it.a}</p></details>)}</div>;
      default: return null;
    }
  };
  return (
    <div className="in">
      <span className="badge b-brand">{category}</span>
      <h1 style={{ fontFamily: 'var(--fd)', fontWeight: 500, fontSize: 30, color: 'var(--heading)', margin: '8px 0' }}>{title}</h1>
      <div className="ameta"><span className="who"><b>{author}</b></span>{minutes > 0 && <span>{t('minutes', { n: minutes })}</span>}</div>
      {quickAnswers.length > 0 && <div className="quick"><div className="k"><Zap className="i" aria-hidden /> {t('quick')}</div><ul>{quickAnswers.map((q, i) => <li key={i}>{q}</li>)}</ul></div>}
      <div className="prose">{(body.content ?? []).map(block)}</div>
    </div>
  );
}
