import type { DocNode } from './post.types';

export const nodeText = (n: DocNode): string => (n.text ?? '') + (n.content ?? []).map(nodeText).join('');

/** Stable heading ids: h-1, h-2… in order of the level-2 headings (TOC is built from H2 only). */
export function tocOf(doc: DocNode): { id: string; text: string }[] {
  return (doc.content ?? [])
    .filter((n) => n.type === 'heading' && Number(n.attrs?.level) === 2)
    .map((n, i) => ({ id: `h-${i + 1}`, text: nodeText(n).trim() }))
    .filter((h) => h.text);
}

/** School ids used by "Chèn trường" blocks (cards rendered inside the article). */
export function blockSchoolIds(doc: DocNode): string[] {
  const out = new Set<string>();
  const walk = (n: DocNode) => {
    if (n.type === 'nkoSchools') for (const id of (n.attrs?.schoolIds as string[] | undefined) ?? []) out.add(id);
    n.content?.forEach(walk);
  };
  walk(doc);
  return [...out];
}

/** /cam-nang/<slug> links inside the article (link preview cards). */
export const postSlugFromHref = (href: string): string | null => /^\/(?:(?:vi|ko|en)\/)?cam-nang\/([a-z0-9-]+)\/?(?:[?#].*)?$/.exec(href)?.[1] ?? null;
