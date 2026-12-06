'use client';
import { createContext, useContext } from 'react';
import { useTranslations } from 'next-intl';
import { Node, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react';
import { Edit3, Trash2 } from 'lucide-react';
import { BLOCK_TYPES, blockSummary, type BlockAttrs, type BlockType } from '../../domain/post-blocks';
import { BLOCK_ICONS } from './block-icons';

/** Opens the block form (lives outside the editor) and writes the result back into the node. */
export interface BlockEditApi {
  edit: (type: BlockType, attrs: BlockAttrs, save: (attrs: BlockAttrs) => void) => void;
  schoolName: (id: string) => string;
  readOnly: boolean;
}
export const BlockEditContext = createContext<BlockEditApi | null>(null);

function AtomView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const t = useTranslations('admin.posts.blocks');
  const api = useContext(BlockEditContext);
  const type = node.type.name as BlockType;
  const attrs = node.attrs.data as BlockAttrs;
  const Icon = BLOCK_ICONS[type];
  const open = () => api?.edit(type, attrs, (next) => updateAttributes({ data: next }));
  return (
    <NodeViewWrapper className="blk" data-drag-handle="" style={selected ? { outline: '2px solid var(--brand)' } : undefined} contentEditable={false}>
      <Icon className="i" aria-hidden />
      <span style={{ minWidth: 0 }}><b>{t(`${type}.name`)}</b> <span className="small muted">{blockSummary(type, attrs, api?.schoolName ?? ((id) => id))}</span></span>
      <span className="sp" />
      {!api?.readOnly && (
        <>
          <button type="button" className="btn btn-out btn-xs" onClick={open}><Edit3 className="i" aria-hidden /> {t('edit')}</button>
          <button type="button" className="btn btn-out btn-xs" aria-label={t('remove')} onClick={() => deleteNode()}><Trash2 className="i" aria-hidden /></button>
        </>
      )}
    </NodeViewWrapper>
  );
}

/**
 * One atom node per block type. All attributes live in `data` in the editor and are flattened to the
 * node's attrs in the saved JSON (see toStoredDoc / fromStoredDoc), which is what the API and website use.
 */
const makeAtom = (name: BlockType) =>
  Node.create({
    name,
    group: 'block',
    atom: true,
    selectable: true,
    draggable: true,
    addAttributes() {
      return {
        data: {
          default: {},
          parseHTML: (el: HTMLElement) => { try { return JSON.parse(el.getAttribute('data-json') ?? '{}'); } catch { return {}; } },
          renderHTML: (a: { data: BlockAttrs }) => ({ 'data-json': JSON.stringify(a.data ?? {}) }),
        },
      };
    },
    parseHTML() { return [{ tag: `div[data-nko="${name}"]` }]; },
    renderHTML({ HTMLAttributes }) { return ['div', { ...HTMLAttributes, 'data-nko': name }]; },
    addNodeView() { return ReactNodeViewRenderer(AtomView); },
  });

export const ATOM_NODES = BLOCK_TYPES.map(makeAtom);

/* ───────── stored JSON ↔ editor JSON ───────── */

interface J { type: string; attrs?: Record<string, unknown>; content?: J[]; [k: string]: unknown }
const ATOMS = new Set<string>(BLOCK_TYPES);

export function fromStoredDoc(doc: J): J {
  const walk = (n: J): J => (ATOMS.has(n.type) ? { type: n.type, attrs: { data: n.attrs ?? {} } } : n.content ? { ...n, content: n.content.map(walk) } : n);
  return walk(doc);
}

export function toStoredDoc(doc: J): J {
  const walk = (n: J): J => {
    if (ATOMS.has(n.type)) return { type: n.type, attrs: (n.attrs?.data as Record<string, unknown>) ?? {} };
    const out: J = { type: n.type };
    if (n.attrs && Object.keys(n.attrs).length) out.attrs = n.attrs;
    if (typeof n.text === 'string') out.text = n.text;
    if (Array.isArray(n.marks)) out.marks = n.marks;
    if (n.content) out.content = n.content.map(walk);
    return out;
  };
  return walk(doc);
}
