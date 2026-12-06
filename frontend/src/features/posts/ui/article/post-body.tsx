import { Fragment, type ReactNode } from 'react';
import { Zap } from 'lucide-react';
import type { SchoolCard as SchoolCardModel } from '@/features/schools/domain/school.types';
import type { DocNode } from '../../domain/post.types';
import { postSlugFromHref } from '../../domain/post-toc';
import { ChecklistBlock, CostBlock, ImageBlock, ScholarshipBlock, SchoolsBlock } from './post-blocks';

export interface BodyLabels { tip: string }

interface Ctx { schools: Map<string, SchoolCardModel>; postId: string; labels: BodyLabels; h2: { n: number }; checklist: { n: number } }

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

function renderText(n: DocNode, key: number): ReactNode {
  let out: ReactNode = n.text ?? '';
  for (const m of n.marks ?? []) {
    if (m.type === 'bold') out = <strong>{out}</strong>;
    else if (m.type === 'italic') out = <em>{out}</em>;
    else if (m.type === 'link') {
      const href = str(m.attrs?.href);
      const slug = postSlugFromHref(href);
      out = slug
        ? <a className="ilink" href={href} data-post={slug}>{out}</a>
        : href.startsWith('/') ? <a href={href}>{out}</a> : <a href={href} target="_blank" rel="noopener noreferrer nofollow">{out}</a>;
    }
  }
  return <Fragment key={key}>{out}</Fragment>;
}

function inline(nodes: DocNode[] | undefined): ReactNode[] {
  return (nodes ?? []).map((n, i) => (n.type === 'hardBreak' ? <br key={i} /> : renderText(n, i)));
}

function block(n: DocNode, key: number, c: Ctx): ReactNode {
  const kids = () => (n.content ?? []).map((x, i) => block(x, i, c));
  const a = n.attrs ?? {};
  switch (n.type) {
    case 'paragraph': return <p key={key}>{inline(n.content)}</p>;
    case 'heading':
      if (Number(a.level) === 2) { c.h2.n += 1; return <h2 key={key} id={`h-${c.h2.n}`}>{inline(n.content)}</h2>; }
      return <h3 key={key}>{inline(n.content)}</h3>;
    case 'bulletList': return <ul key={key}>{kids()}</ul>;
    case 'orderedList': return <ol key={key} start={Number(a.start) || undefined}>{kids()}</ol>;
    case 'listItem': return <li key={key}>{(n.content ?? []).map((x, i) => (x.type === 'paragraph' ? <Fragment key={i}>{inline(x.content)}</Fragment> : block(x, i, c)))}</li>;
    case 'blockquote': return <blockquote key={key}>{kids()}</blockquote>;
    case 'horizontalRule': return <hr key={key} />;
    case 'table': return <div key={key} className="tscr"><table><tbody>{kids()}</tbody></table></div>;
    case 'tableRow': return <tr key={key}>{kids()}</tr>;
    case 'tableHeader': return <th key={key} colSpan={Number(a.colspan) || undefined} rowSpan={Number(a.rowspan) || undefined}>{kids()}</th>;
    case 'tableCell': return <td key={key} colSpan={Number(a.colspan) || undefined} rowSpan={Number(a.rowspan) || undefined}>{kids()}</td>;
    case 'image': return <ImageBlock key={key} src={str(a.src)} alt={str(a.alt)} caption={str(a.caption)} />;
    case 'youtube':
      return (
        <div key={key} className="yt">
          <iframe src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(str(a.videoId))}`} title="YouTube" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen />
        </div>
      );
    case 'nkoTip': return <div key={key} className="callout"><div className="k"><Zap className="i" aria-hidden /> {c.labels.tip}</div>{str(a.text)}</div>;
    case 'nkoChecklist': {
      c.checklist.n += 1;
      return <ChecklistBlock key={key} storageKey={`${c.postId}:${c.checklist.n}`} title={str(a.title)} items={list<{ label: string; hint?: string }>(a.items)} />;
    }
    case 'nkoCost': return <CostBlock key={key} title={str(a.title)} note={str(a.note)} rows={list<{ label: string; krw: number }>(a.rows)} />;
    case 'nkoSchools': {
      const cards = list<string>(a.schoolIds).map((id) => c.schools.get(id)).filter((s): s is SchoolCardModel => !!s);
      return cards.length ? <SchoolsBlock key={key} schools={cards} /> : null;
    }
    case 'nkoScholarship': return <ScholarshipBlock key={key} title={str(a.title)} benefit={str(a.benefit)} deadline={str(a.deadline)} url={str(a.url)} />;
    case 'nkoFaq':
      return (
        <div key={key} className="faq">
          {list<{ q: string; a: string }>(a.items).map((it, i) => <details key={i}><summary>{it.q}</summary><p>{it.a}</p></details>)}
        </div>
      );
    default: return null;
  }
}

/** Renders the whitelisted Tiptap document. H2s get ids h-1… (TOC); interactive blocks are client islands. */
export function PostBody({ doc, postId, schools, labels }: { doc: DocNode; postId: string; schools: SchoolCardModel[]; labels: BodyLabels }) {
  const ctx: Ctx = { schools: new Map(schools.map((s) => [s.id, s])), postId, labels, h2: { n: 0 }, checklist: { n: 0 } };
  return <>{(doc.content ?? []).map((n, i) => block(n, i, ctx))}</>;
}
