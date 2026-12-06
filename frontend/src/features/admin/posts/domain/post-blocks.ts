/**
 * NKO custom blocks in the article editor. Attribute shapes match the backend whitelist
 * (`post-document.ts`) and the website renderer (`features/posts/ui/article/post-body.tsx`).
 */
export const BLOCK_TYPES = ['nkoSchools', 'nkoChecklist', 'nkoCost', 'nkoScholarship', 'nkoTip', 'nkoFaq', 'youtube', 'image'] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];
export type BlockAttrs = Record<string, unknown>;

export const BLOCK_LIMITS = { checklistItems: 40, costRows: 30, faqItems: 15, schoolCards: 4 } as const;

export const DEFAULT_ATTRS: Record<BlockType, () => BlockAttrs> = {
  nkoSchools: () => ({ schoolIds: [] }),
  nkoChecklist: () => ({ title: '', items: [{ label: '', hint: '' }] }),
  nkoCost: () => ({ title: '', note: '', rows: [{ label: '', krw: 0 }] }),
  nkoScholarship: () => ({ title: '', benefit: '', deadline: '', url: '' }),
  nkoTip: () => ({ text: '' }),
  nkoFaq: () => ({ items: [{ q: '', a: '' }] }),
  youtube: () => ({ videoId: '' }),
  image: () => ({ src: '', alt: '', caption: '' }),
};

/** YouTube id from a watch / share / shorts / embed link, or the bare 11-character id. */
export function youtubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i.exec(s);
  return m ? m[1] : null;
}

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Drops empty rows and trims text before the block goes into the document. Returns an error key when unusable. */
export function cleanBlock(type: BlockType, a: BlockAttrs): { attrs: BlockAttrs } | { error: string } {
  switch (type) {
    case 'nkoSchools': {
      const ids = arr<string>(a.schoolIds).slice(0, BLOCK_LIMITS.schoolCards);
      return ids.length ? { attrs: { schoolIds: ids } } : { error: 'needSchool' };
    }
    case 'nkoChecklist': {
      const items = arr<{ label: string; hint: string }>(a.items).map((i) => ({ label: str(i.label).trim(), hint: str(i.hint).trim() })).filter((i) => i.label);
      return items.length ? { attrs: { title: str(a.title).trim(), items } } : { error: 'needItem' };
    }
    case 'nkoCost': {
      const rows = arr<{ label: string; krw: number }>(a.rows).map((r) => ({ label: str(r.label).trim(), krw: Math.max(0, Math.round(Number(r.krw) || 0)) })).filter((r) => r.label);
      return rows.length ? { attrs: { title: str(a.title).trim(), note: str(a.note).trim(), rows } } : { error: 'needItem' };
    }
    case 'nkoScholarship': {
      const title = str(a.title).trim();
      if (!title) return { error: 'needTitle' };
      const url = str(a.url).trim();
      if (url && !/^https?:\/\//i.test(url) && !/^\/(?!\/)/.test(url)) return { error: 'badUrl' };
      return { attrs: { title, benefit: str(a.benefit).trim(), deadline: str(a.deadline), url } };
    }
    case 'nkoTip': {
      const text = str(a.text).trim();
      return text ? { attrs: { text } } : { error: 'needText' };
    }
    case 'nkoFaq': {
      const items = arr<{ q: string; a: string }>(a.items).map((i) => ({ q: str(i.q).trim(), a: str(i.a).trim() })).filter((i) => i.q && i.a);
      return items.length ? { attrs: { items } } : { error: 'needItem' };
    }
    case 'youtube': {
      const id = youtubeId(str(a.videoId));
      return id ? { attrs: { videoId: id } } : { error: 'badYoutube' };
    }
    case 'image': {
      const src = str(a.src).trim();
      return src.startsWith('https://') ? { attrs: { src, alt: str(a.alt).trim(), caption: str(a.caption).trim() } } : { error: 'needImage' };
    }
  }
}

/** Short line shown on the block chip inside the editor. */
export function blockSummary(type: BlockType, a: BlockAttrs, schoolName: (id: string) => string): string {
  switch (type) {
    case 'nkoSchools': return arr<string>(a.schoolIds).map(schoolName).join(', ');
    case 'nkoChecklist': return [str(a.title), `${arr(a.items).length}`].filter(Boolean).join(' · ');
    case 'nkoCost': return [str(a.title), `${arr(a.rows).length}`].filter(Boolean).join(' · ');
    case 'nkoScholarship': return [str(a.title), str(a.deadline)].filter(Boolean).join(' · ');
    case 'nkoTip': return str(a.text).slice(0, 90);
    case 'nkoFaq': return arr<{ q: string }>(a.items).map((i) => i.q).slice(0, 2).join(' · ');
    case 'youtube': return str(a.videoId);
    case 'image': return str(a.caption) || str(a.alt) || str(a.src).split('/').pop() || '';
  }
}
