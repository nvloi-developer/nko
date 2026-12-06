'use client';
/* eslint-disable @next/next/no-img-element -- CMS preview of an uploaded article image */
import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { DropZone, useImageUpload } from '@/features/admin/shared/ui/image-field';
import type { SchoolOption } from '@/features/admin/shared/infrastructure/sales-options';
import { BLOCK_LIMITS, cleanBlock, youtubeId, type BlockAttrs, type BlockType } from '../../domain/post-blocks';

type Row = Record<string, string | number>;
const rows = (v: unknown): Row[] => (Array.isArray(v) ? (v as Row[]) : []);
const s = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));

/** Form for one NKO block (insert or edit). Rows are edited inline; empty rows are dropped on save. */
export function BlockDialog({ type, initial, schools, onSave, onClose }: {
  type: BlockType; initial: BlockAttrs; schools: SchoolOption[]; onSave: (a: BlockAttrs) => void; onClose: () => void;
}) {
  const t = useTranslations('admin.posts.blocks');
  const tc = useTranslations('admin.common');
  const [a, setA] = useState<BlockAttrs>(initial);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string, v: unknown) => setA((x) => ({ ...x, [k]: v }));
  const save = () => {
    const r = cleanBlock(type, a);
    if ('error' in r) { setError(t(`errors.${r.error}` as 'errors.needItem')); return; }
    onSave(r.attrs);
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t(`${type}.name`)} closeLabel={tc('close')} className="wide"
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{tc('cancel')}</Button><Button size="sm" onClick={save}>{t('apply')}</Button></>}>
      <p className="small muted" style={{ marginTop: 0 }}>{t(`${type}.hint`)}</p>
      {type === 'nkoTip' && <Field label={t('nkoTip.text')}><textarea className="inp" rows={4} maxLength={1200} value={s(a.text)} onChange={(e) => set('text', e.target.value)} /></Field>}
      {type === 'youtube' && <YoutubeForm value={s(a.videoId)} onChange={(v) => set('videoId', v)} />}
      {type === 'image' && <ImageForm a={a} set={set} />}
      {type === 'nkoScholarship' && (
        <>
          <Field label={t('nkoScholarship.title')} required><input className="inp" maxLength={160} value={s(a.title)} onChange={(e) => set('title', e.target.value)} /></Field>
          <Field label={t('nkoScholarship.benefit')}><input className="inp" maxLength={200} value={s(a.benefit)} onChange={(e) => set('benefit', e.target.value)} /></Field>
          <div className="f2">
            <Field label={t('nkoScholarship.deadline')} hint={t('nkoScholarship.deadlineHint')}><input className="inp" type="date" value={s(a.deadline)} onChange={(e) => set('deadline', e.target.value)} /></Field>
            <Field label={t('nkoScholarship.url')}><input className="inp" type="url" maxLength={1000} placeholder="https://" value={s(a.url)} onChange={(e) => set('url', e.target.value)} /></Field>
          </div>
        </>
      )}
      {type === 'nkoChecklist' && (
        <>
          <Field label={t('nkoChecklist.title')}><input className="inp" maxLength={120} value={s(a.title)} onChange={(e) => set('title', e.target.value)} /></Field>
          <RowsEditor rows={rows(a.items)} onChange={(v) => set('items', v)} max={BLOCK_LIMITS.checklistItems} blank={{ label: '', hint: '' }}
            cols={[{ key: 'label', label: t('nkoChecklist.label'), max: 200 }, { key: 'hint', label: t('nkoChecklist.itemHint'), max: 200 }]} />
        </>
      )}
      {type === 'nkoCost' && (
        <>
          <Field label={t('nkoCost.title')}><input className="inp" maxLength={120} value={s(a.title)} onChange={(e) => set('title', e.target.value)} /></Field>
          <RowsEditor rows={rows(a.rows)} onChange={(v) => set('rows', v)} max={BLOCK_LIMITS.costRows} blank={{ label: '', krw: 0 }}
            cols={[{ key: 'label', label: t('nkoCost.label'), max: 160 }, { key: 'krw', label: t('nkoCost.krw'), number: true }]} />
          <Field label={t('nkoCost.note')}><input className="inp" maxLength={300} value={s(a.note)} onChange={(e) => set('note', e.target.value)} /></Field>
        </>
      )}
      {type === 'nkoFaq' && (
        <RowsEditor rows={rows(a.items)} onChange={(v) => set('items', v)} max={BLOCK_LIMITS.faqItems} blank={{ q: '', a: '' }} stacked
          cols={[{ key: 'q', label: t('nkoFaq.q'), max: 300 }, { key: 'a', label: t('nkoFaq.a'), max: 2000, long: true }]} />
      )}
      {type === 'nkoSchools' && <SchoolPicker schools={schools} value={Array.isArray(a.schoolIds) ? (a.schoolIds as string[]) : []} max={BLOCK_LIMITS.schoolCards} onChange={(v) => set('schoolIds', v)} />}
      {error && <p className="err small" role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}
    </Dialog>
  );
}

function RowsEditor({ rows: list, onChange, cols, max, blank, stacked }: {
  rows: Row[]; onChange: (v: Row[]) => void; max: number; blank: Row; stacked?: boolean;
  cols: { key: string; label: string; max?: number; number?: boolean; long?: boolean }[];
}) {
  const t = useTranslations('admin.posts.blocks');
  const items = list.length ? list : [blank];
  const patch = (i: number, k: string, v: string | number) => onChange(items.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <div className="field">
      {items.map((r, i) => (
        <div key={i} className={stacked ? 'card' : 'row'} style={stacked ? { padding: 10, marginBottom: 8 } : { gap: 8, marginBottom: 8, alignItems: 'flex-start' }}>
          {cols.map((c) => {
            const common = { className: 'inp', 'aria-label': `${c.label} ${i + 1}`, placeholder: c.label, value: s(r[c.key]) };
            return c.long
              ? <textarea key={c.key} {...common} rows={3} maxLength={c.max} style={{ marginTop: 6 }} onChange={(e) => patch(i, c.key, e.target.value)} />
              : <input key={c.key} {...common} type={c.number ? 'number' : 'text'} min={c.number ? 0 : undefined} maxLength={c.max}
                style={c.number ? { maxWidth: 160 } : { flex: 1, minWidth: 0 }} onChange={(e) => patch(i, c.key, c.number ? Number(e.target.value) : e.target.value)} />;
          })}
          <Button variant="outline" size="xs" aria-label={t('removeRow')} onClick={() => onChange(items.filter((_, j) => j !== i))} disabled={items.length === 1}><Trash2 className="i" /></Button>
        </div>
      ))}
      {items.length < max && <Button variant="outline" size="xs" onClick={() => onChange([...items, blank])}><Plus className="i" aria-hidden /> {t('addRow')}</Button>}
    </div>
  );
}

function YoutubeForm({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useTranslations('admin.posts.blocks');
  const id = youtubeId(value);
  return (
    <>
      <Field label={t('youtube.link')} hint={id ? t('youtube.ok', { id }) : undefined}><input className="inp" placeholder="https://www.youtube.com/watch?v=…" value={value} onChange={(e) => onChange(e.target.value)} /></Field>
      {id && <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" style={{ width: 240, borderRadius: 8 }} />}
    </>
  );
}

function ImageForm({ a, set }: { a: BlockAttrs; set: (k: string, v: unknown) => void }) {
  const t = useTranslations('admin.posts.blocks');
  const { upload, busy } = useImageUpload();
  const pick = async (files: FileList) => { const [u] = await upload([files[0]]); if (u) set('src', u); };
  return (
    <>
      {s(a.src) ? (
        <div className="card" style={{ overflow: 'hidden', marginBottom: 12 }}>
          <img src={s(a.src)} alt="" style={{ display: 'block', maxHeight: 220, width: '100%', objectFit: 'contain', background: 'var(--surface2)' }} />
          <div style={{ padding: '8px 10px' }}><Button variant="outline" size="xs" onClick={() => set('src', '')}>{t('image.replace')}</Button></div>
        </div>
      ) : <DropZone onFiles={(f) => void pick(f)} busy={busy}>{t('image.drop')}</DropZone>}
      <Field label={t('image.alt')} hint={t('image.altHint')}><input className="inp" maxLength={200} value={s(a.alt)} onChange={(e) => set('alt', e.target.value)} /></Field>
      <Field label={t('image.caption')}><input className="inp" maxLength={300} value={s(a.caption)} onChange={(e) => set('caption', e.target.value)} /></Field>
    </>
  );
}

/** Searchable checkbox list of schools (also used for "Trường liên quan"). */
export function SchoolPicker({ schools, value, onChange, max }: { schools: SchoolOption[]; value: string[]; onChange: (v: string[]) => void; max: number }) {
  const t = useTranslations('admin.posts');
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return term ? schools.filter((x) => x.name.toLowerCase().includes(term)) : schools;
  }, [q, schools]);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : value.length < max ? [...value, id] : value);
  return (
    <>
      <input className="inp" type="search" placeholder={t('schoolSearch')} aria-label={t('schoolSearch')} value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 10 }} />
      <p className="xs muted" style={{ margin: '0 0 6px' }}>{t('schoolPicked', { n: value.length, max })}</p>
      <div className="picklist">
        {shown.map((x) => (
          <label key={x.id}><input type="checkbox" checked={value.includes(x.id)} disabled={!value.includes(x.id) && value.length >= max} onChange={() => toggle(x.id)} /> <span><b>{x.name}</b></span></label>
        ))}
      </div>
    </>
  );
}
