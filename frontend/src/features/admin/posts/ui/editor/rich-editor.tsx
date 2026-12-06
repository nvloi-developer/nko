'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import { Bold, Italic, Link2, List, ListOrdered, Quote, Redo2, Table2, Undo2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { ROUTES } from '@/shared/constants/routes';
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value';
import type { SchoolOption } from '@/features/admin/shared/infrastructure/sales-options';
import type { DocNode } from '@/features/posts/domain/post.types';
import { BLOCK_TYPES, DEFAULT_ATTRS, type BlockAttrs, type BlockType } from '../../domain/post-blocks';
import { postRepository } from '../../infrastructure/post.repository';
import { ATOM_NODES, BlockEditContext, fromStoredDoc, toStoredDoc, type BlockEditApi } from './atom-nodes';
import { BlockDialog } from './block-dialog';
import { BLOCK_ICONS } from './block-icons';

type Json = Parameters<typeof toStoredDoc>[0];
const INSERT_ORDER: BlockType[] = ['nkoSchools', 'nkoChecklist', 'nkoCost', 'nkoScholarship', 'nkoTip', 'nkoFaq', 'youtube', 'image'];

/**
 * Tiptap editor limited to what the website renders: H2/H3, bold, italic, lists, quote, link, table and
 * the NKO blocks. No font or colour controls (every article follows the NKO theme).
 */
export function RichEditor({ value, onChange, schools, readOnly, label }: {
  value: DocNode; onChange: (d: DocNode) => void; schools: SchoolOption[]; readOnly?: boolean; label: string;
}) {
  const t = useTranslations('admin.posts.editor');
  const tb = useTranslations('admin.posts.blocks');
  const [dialog, setDialog] = useState<{ type: BlockType; attrs: BlockAttrs; save: (a: BlockAttrs) => void } | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, code: false, codeBlock: false, strike: false, underline: false, link: { openOnClick: false, autolink: true, defaultProtocol: 'https' } }),
      Table.configure({ resizable: false }), TableRow, TableHeader, TableCell,
      ...ATOM_NODES,
    ],
    content: fromStoredDoc(value as Json),
    editorProps: { attributes: { class: 'doc prose', 'aria-label': label, role: 'textbox', 'aria-multiline': 'true' } },
    onUpdate: ({ editor: e }) => onChangeRef.current(toStoredDoc(e.getJSON() as Json) as DocNode),
  });

  useEffect(() => { editor?.setEditable(!readOnly, false); }, [editor, readOnly]);

  const names = useMemo(() => new Map(schools.map((x) => [x.id, x.name])), [schools]);
  const api: BlockEditApi = useMemo(() => ({
    edit: (type, attrs, save) => setDialog({ type, attrs, save }),
    schoolName: (id) => names.get(id) ?? '…',
    readOnly: !!readOnly,
  }), [names, readOnly]);

  const insert = (type: BlockType) => setDialog({
    type, attrs: DEFAULT_ATTRS[type](),
    // Insert after the selection: a freshly inserted block stays selected and would otherwise be replaced.
    save: (attrs) => { if (editor) editor.chain().focus().insertContentAt(editor.state.selection.to, { type, attrs: { data: attrs } }).run(); },
  });

  return (
    <BlockEditContext.Provider value={api}>
      <div className="rte">
        {!readOnly && editor && <Toolbar editor={editor} onLink={() => setLinkOpen(true)} onInsert={insert} t={t} tb={tb} />}
        <EditorContent editor={editor} />
      </div>
      {dialog && <BlockDialog type={dialog.type} initial={dialog.attrs} schools={schools} onClose={() => setDialog(null)} onSave={(a) => { dialog.save(a); setDialog(null); }} />}
      {linkOpen && editor && <LinkDialog editor={editor} onClose={() => setLinkOpen(false)} />}
    </BlockEditContext.Provider>
  );
}

function Toolbar({ editor, onLink, onInsert, t, tb }: {
  editor: Editor; onLink: () => void; onInsert: (b: BlockType) => void;
  t: ReturnType<typeof useTranslations<'admin.posts.editor'>>; tb: ReturnType<typeof useTranslations<'admin.posts.blocks'>>;
}) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive('heading', { level: 2 }), h3: e.isActive('heading', { level: 3 }), bold: e.isActive('bold'), italic: e.isActive('italic'),
      ul: e.isActive('bulletList'), ol: e.isActive('orderedList'), quote: e.isActive('blockquote'), link: e.isActive('link'), table: e.isActive('table'),
      undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const btn = (on: boolean, title: string, run: () => void, child: React.ReactNode, disabled = false) => (
    <button type="button" title={title} aria-label={title} aria-pressed={on} disabled={disabled} onClick={run} style={on ? { background: 'var(--surface3)', color: 'var(--heading)' } : undefined}>{child}</button>
  );
  const c = () => editor.chain().focus();
  return (
    <div className="tb" role="toolbar" aria-label={t('toolbar')}>
      {btn(s.h2, t('h2'), () => c().toggleHeading({ level: 2 }).run(), 'H2')}
      {btn(s.h3, t('h3'), () => c().toggleHeading({ level: 3 }).run(), 'H3')}
      {btn(s.bold, t('bold'), () => c().toggleBold().run(), <Bold className="i" />)}
      {btn(s.italic, t('italic'), () => c().toggleItalic().run(), <Italic className="i" />)}
      {btn(s.ul, t('bullet'), () => c().toggleBulletList().run(), <List className="i" />)}
      {btn(s.ol, t('ordered'), () => c().toggleOrderedList().run(), <ListOrdered className="i" />)}
      {btn(s.link, t('link'), onLink, <Link2 className="i" />)}
      {btn(s.quote, t('quote'), () => c().toggleBlockquote().run(), <Quote className="i" />)}
      {s.table
        ? <>
          {btn(false, t('rowAdd'), () => c().addRowAfter().run(), '+R')}
          {btn(false, t('colAdd'), () => c().addColumnAfter().run(), '+C')}
          {btn(false, t('rowDel'), () => c().deleteRow().run(), '−R')}
          {btn(false, t('colDel'), () => c().deleteColumn().run(), '−C')}
          {btn(false, t('tableDel'), () => c().deleteTable().run(), <><Table2 className="i" />×</>)}
        </>
        : btn(false, t('table'), () => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), <Table2 className="i" />)}
      {btn(false, t('undo'), () => c().undo().run(), <Undo2 className="i" />, !s.undo)}
      {btn(false, t('redo'), () => c().redo().run(), <Redo2 className="i" />, !s.redo)}
      <span className="sepv" />
      {INSERT_ORDER.filter((b) => BLOCK_TYPES.includes(b)).map((b) => {
        const Icon = BLOCK_ICONS[b];
        return <button key={b} type="button" className="ins" onClick={() => onInsert(b)}><Icon className="i" aria-hidden /> {tb(`${b}.name`)}</button>;
      })}
    </div>
  );
}

/** Link: any https / site link, or search another Cẩm nang article (internal links get a hover preview on the website). */
function LinkDialog({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const t = useTranslations('admin.posts.editor');
  const tc = useTranslations('admin.common');
  const [href, setHref] = useState<string>(() => (editor.getAttributes('link').href as string | undefined) ?? '');
  const [q, setQ] = useState('');
  const term = useDebouncedValue(q.trim(), 250);
  const opts = useQuery({ queryKey: ['admin', 'posts', 'options', term], queryFn: () => postRepository.options(term), enabled: term.length >= 2 });
  const valid = /^https?:\/\/\S+$/i.test(href) || /^\/(?!\/)\S*$/.test(href) || /^(mailto|tel):\S+$/i.test(href);
  const apply = () => {
    const chain = editor.chain().focus().extendMarkRange('link');
    if (!href.trim()) chain.unsetLink().run();
    else if (editor.state.selection.empty && !editor.isActive('link')) chain.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    else chain.setLink({ href }).run();
    onClose();
  };
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('linkTitle')} closeLabel={tc('close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{tc('cancel')}</Button><Button size="sm" disabled={!!href.trim() && !valid} onClick={apply}>{href.trim() ? t('linkApply') : t('linkRemove')}</Button></>}>
      <Field label={t('linkUrl')} hint={t('linkHint')} error={href.trim() && !valid ? t('linkBad') : undefined}><input className="inp" value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://" /></Field>
      <Field label={t('linkPost')}><input className="inp" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('linkPostPh')} /></Field>
      {!!opts.data?.length && (
        <div className="picklist">
          {opts.data.map((p) => (
            <button key={p.id} type="button" className="linkbtn" style={{ display: 'block', textAlign: 'left', padding: '6px 4px' }} onClick={() => setHref(ROUTES.post(p.slug))}>{p.title}</button>
          ))}
        </div>
      )}
    </Dialog>
  );
}
