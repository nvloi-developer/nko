import { ValidationError } from '../../../shared/domain/domain-error';

/**
 * Body of a Cẩm nang post = the editor document (Tiptap / ProseMirror JSON).
 * Only the node and mark types below are accepted, so the website renders it with its own
 * components and never injects raw HTML. Anything else is rejected on save.
 */
export interface DocNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNode[];
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  text?: string;
}

export const POST_DOC_LIMITS = {
  maxBytes: 300_000,
  maxDepth: 12,
  checklistItems: 40,
  costRows: 30,
  faqItems: 15,
  schoolCards: 4,
} as const;

const TEXT_BLOCKS = new Set(['paragraph', 'heading']);
const CONTAINERS = new Set(['doc', 'bulletList', 'orderedList', 'listItem', 'blockquote', 'table', 'tableRow', 'tableHeader', 'tableCell']);
const ATOMS = new Set(['image', 'youtube', 'nkoChecklist', 'nkoCost', 'nkoTip', 'nkoSchools', 'nkoScholarship', 'nkoFaq', 'horizontalRule']);
const INLINE = new Set(['text', 'hardBreak']);
const MARKS = new Set(['bold', 'italic', 'link']);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const YOUTUBE_ID = /^[\w-]{11}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const str = (v: unknown, max: number, field: string, required = false): string => {
  if (v === undefined || v === null || v === '') {
    if (required) throw new ValidationError(`${field} is required`);
    return '';
  }
  if (typeof v !== 'string') throw new ValidationError(`${field} must be text`);
  const s = v.trim();
  if (s.length > max) throw new ValidationError(`${field} is too long (max ${max})`);
  if (required && !s) throw new ValidationError(`${field} is required`);
  return s;
};

const arr = (v: unknown, max: number, field: string): unknown[] => {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) throw new ValidationError(`${field} must be a list`);
  if (v.length > max) throw new ValidationError(`${field}: at most ${max} items`);
  return v;
};

/** Links: web, site-relative, mail and phone only (no javascript:, data:…). */
export function safeHref(href: unknown): string {
  const h = str(href, 1000, 'link', true);
  if (/^https?:\/\//i.test(h) || /^\/(?!\/)/.test(h) || /^mailto:/i.test(h) || /^tel:/i.test(h)) return h;
  throw new ValidationError(`Link not allowed: ${h.slice(0, 60)}`);
}

const safeImageSrc = (src: unknown): string => {
  const s = str(src, 1000, 'image', true);
  if (!/^https:\/\//i.test(s)) throw new ValidationError('Images must use https');
  return s;
};

function cleanAtomAttrs(type: string, a: Record<string, unknown>): Record<string, unknown> {
  switch (type) {
    case 'image':
      return { src: safeImageSrc(a.src), alt: str(a.alt, 200, 'image alt'), caption: str(a.caption, 300, 'image caption') };
    case 'youtube': {
      const id = str(a.videoId, 20, 'YouTube id', true);
      if (!YOUTUBE_ID.test(id)) throw new ValidationError('Invalid YouTube id');
      return { videoId: id };
    }
    case 'nkoChecklist':
      return {
        title: str(a.title, 120, 'checklist title'),
        items: arr(a.items, POST_DOC_LIMITS.checklistItems, 'checklist').map((it, i) => {
          const o = (it ?? {}) as Record<string, unknown>;
          return { label: str(o.label, 200, `checklist[${i}]`, true), hint: str(o.hint, 200, `checklist[${i}] hint`) };
        }),
      };
    case 'nkoCost':
      return {
        title: str(a.title, 120, 'cost title'),
        note: str(a.note, 300, 'cost note'),
        rows: arr(a.rows, POST_DOC_LIMITS.costRows, 'cost rows').map((r, i) => {
          const o = (r ?? {}) as Record<string, unknown>;
          const krw = Number(o.krw);
          if (!Number.isFinite(krw) || krw < 0 || krw > 10_000_000_000) throw new ValidationError(`cost[${i}]: invalid amount`);
          return { label: str(o.label, 160, `cost[${i}]`, true), krw: Math.round(krw) };
        }),
      };
    case 'nkoTip':
      return { text: str(a.text, 1200, 'tip', true) };
    case 'nkoSchools': {
      const ids = arr(a.schoolIds, POST_DOC_LIMITS.schoolCards, 'school cards').map((x) => String(x));
      if (!ids.length || ids.some((x) => !UUID.test(x))) throw new ValidationError('School cards need valid schools');
      return { schoolIds: [...new Set(ids)] };
    }
    case 'nkoScholarship': {
      const deadline = str(a.deadline, 10, 'scholarship deadline');
      if (deadline && !DATE.test(deadline)) throw new ValidationError('Scholarship deadline must be YYYY-MM-DD');
      return {
        title: str(a.title, 160, 'scholarship title', true),
        benefit: str(a.benefit, 200, 'scholarship benefit'),
        deadline,
        url: a.url ? safeHref(a.url) : '',
      };
    }
    case 'nkoFaq':
      return {
        items: arr(a.items, POST_DOC_LIMITS.faqItems, 'FAQ').map((it, i) => {
          const o = (it ?? {}) as Record<string, unknown>;
          return { q: str(o.q, 300, `FAQ[${i}] question`, true), a: str(o.a, 2000, `FAQ[${i}] answer`, true) };
        }),
      };
    default:
      return {};
  }
}

function cleanNode(n: unknown, depth: number): DocNode {
  if (depth > POST_DOC_LIMITS.maxDepth) throw new ValidationError('Document is nested too deeply');
  if (!n || typeof n !== 'object') throw new ValidationError('Invalid document node');
  const node = n as DocNode;
  const type = node.type;
  if (type === 'text') {
    const text = typeof node.text === 'string' ? node.text : '';
    const marks = (node.marks ?? []).map((m) => {
      if (!MARKS.has(m?.type)) throw new ValidationError(`Formatting not allowed: ${m?.type}`);
      return m.type === 'link' ? { type: 'link', attrs: { href: safeHref(m.attrs?.href) } } : { type: m.type };
    });
    return marks.length ? { type, text, marks } : { type, text };
  }
  if (type === 'hardBreak' || type === 'horizontalRule') return { type };
  if (ATOMS.has(type)) return { type, attrs: cleanAtomAttrs(type, node.attrs ?? {}) };
  if (!TEXT_BLOCKS.has(type) && !CONTAINERS.has(type)) throw new ValidationError(`Block not allowed: ${String(type)}`);
  const out: DocNode = { type };
  if (type === 'heading') {
    const level = Number(node.attrs?.level);
    out.attrs = { level: level === 3 ? 3 : 2 };
  }
  if (type === 'orderedList' && node.attrs?.start && Number(node.attrs.start) > 1) out.attrs = { start: Math.floor(Number(node.attrs.start)) };
  if ((type === 'tableCell' || type === 'tableHeader') && node.attrs) {
    const colspan = Number(node.attrs.colspan) || 1;
    const rowspan = Number(node.attrs.rowspan) || 1;
    out.attrs = { colspan: Math.min(colspan, 10), rowspan: Math.min(rowspan, 50) };
  }
  const children = (node.content ?? []).map((c) => cleanNode(c, depth + 1));
  if (TEXT_BLOCKS.has(type) && children.some((c) => !INLINE.has(c.type))) throw new ValidationError(`${type} can only hold text`);
  if (children.length) out.content = children;
  return out;
}

/** Validates + normalises the editor JSON. Throws ValidationError on anything outside the whitelist. */
export function sanitizePostDocument(input: unknown): DocNode {
  let size = 0;
  try {
    size = JSON.stringify(input ?? null).length;
  } catch {
    throw new ValidationError('Invalid document');
  }
  if (size > POST_DOC_LIMITS.maxBytes) throw new ValidationError('Document is too large');
  if (!input || typeof input !== 'object' || (input as DocNode).type !== 'doc') throw new ValidationError('Document must start with a doc node');
  return cleanNode(input, 0);
}

function walk(n: DocNode, visit: (n: DocNode) => void): void {
  visit(n);
  n.content?.forEach((c) => walk(c, visit));
}

/** Visible text (for reading time and "is the body empty?"). */
export function documentText(doc: DocNode): string {
  const parts: string[] = [];
  walk(doc, (n) => {
    if (n.type === 'text' && n.text) parts.push(n.text);
    const a = n.attrs ?? {};
    if (n.type === 'nkoTip') parts.push(String(a.text ?? ''));
    if (n.type === 'nkoFaq') (a.items as { q: string; a: string }[]).forEach((i) => parts.push(i.q, i.a));
    if (n.type === 'nkoChecklist') (a.items as { label: string }[]).forEach((i) => parts.push(i.label));
  });
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/** ~220 words a minute, at least 1. */
export function readingMinutes(doc: DocNode): number {
  const words = documentText(doc).split(' ').filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** Schools used by "Chèn trường" blocks. */
export function documentSchoolIds(doc: DocNode): string[] {
  const ids = new Set<string>();
  walk(doc, (n) => {
    if (n.type === 'nkoSchools') (n.attrs?.schoolIds as string[]).forEach((id) => ids.add(id));
  });
  return [...ids];
}

/** Slugs of other Cẩm nang posts linked from the body (for hover previews). */
export function documentPostSlugs(doc: DocNode): string[] {
  const slugs = new Set<string>();
  walk(doc, (n) => {
    n.marks?.forEach((m) => {
      if (m.type !== 'link') return;
      const href = String(m.attrs?.href ?? '');
      const match = /(?:^|nko\.vn)(?:\/(?:vi|ko|en))?\/cam-nang\/([a-z0-9-]+)\/?(?:[?#].*)?$/i.exec(href);
      if (match) slugs.add(match[1].toLowerCase());
    });
  });
  return [...slugs];
}
