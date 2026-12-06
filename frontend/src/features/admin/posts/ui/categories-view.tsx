'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { LOCALES, type Locale } from '@/shared/config/i18n';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { ConfirmDialog } from '@/features/admin/shared/ui/confirm-dialog';
import { DataTable, type ColumnDef } from '@/features/admin/shared/ui/data-table';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { SectionHead } from '@/features/admin/shared/ui/work-list';
import { MetroLine } from '@/features/posts/ui/metro-line';
import { categoryName, slugify, type PostCategory } from '../domain/post-admin';
import { postKeys, postRepository } from '../infrastructure/post.repository';

const CODE = /^[a-z][a-z0-9_]{1,30}$/;
const toCode = (name: string) => slugify(name).replace(/-/g, '_').replace(/^[^a-z]+/, '').slice(0, 31);

/** /admin/post-categories (super_admin): post types (VI required, KO/EN optional) + the 6 journey stages (fixed in code). */
export function CategoriesView() {
  const t = useTranslations('admin');
  const q = useQuery({ queryKey: postKeys.overview, queryFn: postRepository.overview });
  const [editing, setEditing] = useState<PostCategory | 'new' | null>(null);
  const [deleting, setDeleting] = useState<PostCategory | null>(null);
  const invalidate = [postKeys.overview, postKeys.categories];
  const remove = useAdminMutation((c: PostCategory) => postRepository.removeCategory(c.id), { success: t('common.deleted'), invalidate, onSuccess: () => setDeleting(null) });
  const list = q.data?.categories;
  const counts = Object.fromEntries((q.data?.stages ?? []).map((s) => [s.stage, s.count]));

  const columns: ColumnDef<PostCategory, unknown>[] = [
    { id: 'order', header: t('postCats.colOrder'), meta: { className: 'mono', thStyle: { width: 80 } }, cell: ({ row }) => row.original.sortOrder },
    { id: 'name', header: t('postCats.colName'), cell: ({ row }) => <><b>{categoryName(row.original)}</b> <code className="xs muted">{row.original.code}</code></> },
    {
      id: 'langs', header: t('postCats.colLangs'), cell: ({ row }) => (
        <span className="langdots">{(['ko', 'en'] as Locale[]).map((l) => <span key={l} className={row.original.translations.some((x) => x.locale === l) ? 'on' : undefined}>{l.toUpperCase()}</span>)}</span>
      ),
    },
    { id: 'count', header: t('postCats.colCount'), meta: { className: 'mono' }, cell: ({ row }) => row.original.postCount },
    {
      id: 'actions', header: '', cell: ({ row }) => (
        <div className="row" style={{ gap: 4 }}>
          <Button variant="outline" size="xs" onClick={() => setEditing(row.original)}><Edit3 className="i" aria-hidden /> {t('common.edit')}</Button>
          <Button variant="outline" size="xs" style={{ color: 'var(--danger)' }} aria-label={t('common.delete')} disabled={row.original.postCount > 0}
            title={row.original.postCount > 0 ? t('postCats.inUse') : undefined} onClick={() => setDeleting(row.original)}><Trash2 className="i" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('postCats.title')} crumb={t('posts.crumb')} actions={<Button size="sm" onClick={() => setEditing('new')}><Plus className="i" aria-hidden /> {t('postCats.add')}</Button>} />
      <div className="card">
        <SectionHead title={t('postCats.secCats')} count={list?.length} desc={t('postCats.secCatsD')} />
        <DataTable columns={columns} data={list} loading={q.isPending} error={q.isError} onRetry={() => void q.refetch()} rowKey={(r) => r.id} empty={{ title: t('postCats.empty') }} />
      </div>
      <div className="card mt16">
        <SectionHead title={t('postCats.secStages')} desc={t('postCats.secStagesD')} />
        <div style={{ padding: '0 18px 18px' }}>
          <MetroLine selected={null} counts={counts} />
          <p className="xs muted mt8">{t('postCats.general', { n: q.data?.general ?? 0 })}</p>
        </div>
      </div>
      {editing && <CategoryDialog item={editing === 'new' ? null : editing} nextOrder={(list?.length ?? 0) + 1} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)} title={t('postCats.deleteT', { name: deleting ? categoryName(deleting) : '' })} description={t('postCats.deleteD')} loading={remove.isPending} onConfirm={() => deleting && remove.mutate(deleting)} />
    </>
  );
}

function CategoryDialog({ item, nextOrder, onClose }: { item: PostCategory | null; nextOrder: number; onClose: () => void }) {
  const t = useTranslations('admin');
  const [names, setNames] = useState<Record<Locale, string>>(() => Object.fromEntries(LOCALES.map((l) => [l, item?.translations.find((x) => x.locale === l)?.name ?? ''])) as Record<Locale, string>);
  const [code, setCode] = useState(item?.code ?? '');
  const [order, setOrder] = useState(String(item?.sortOrder ?? nextOrder));
  const codeShown = code || toCode(names.vi);
  const valid = !!names.vi.trim() && CODE.test(codeShown);
  const save = useAdminMutation(() => {
    const body = { code: codeShown, sortOrder: Math.max(0, Math.min(999, Number(order) || 0)), translations: LOCALES.filter((l) => names[l].trim()).map((l) => ({ locale: l, name: names[l].trim() })) };
    return item ? postRepository.updateCategory(item.id, body) : postRepository.createCategory(body);
  }, { success: t('common.saved'), invalidate: [postKeys.overview, postKeys.categories], onSuccess: onClose });
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={item ? t('postCats.editT') : t('postCats.add')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" disabled={!valid} loading={save.isPending} onClick={() => save.mutate(undefined)}>{t('common.save')}</Button></>}>
      {LOCALES.map((l) => (
        <Field key={l} label={t(`common.langTab.${l}`)} required={l === 'vi'} hint={l !== 'vi' ? t('postCats.optional') : undefined}>
          <input className="inp" maxLength={60} value={names[l]} onChange={(e) => setNames((n) => ({ ...n, [l]: e.target.value }))} />
        </Field>
      ))}
      <div className="f2">
        <Field label={t('common.code')} hint={t('postCats.codeHint')} error={codeShown && !CODE.test(codeShown) ? t('postCats.codeBad') : undefined}>
          <input className="inp" maxLength={31} value={code} placeholder={codeShown} onChange={(e) => setCode(e.target.value.toLowerCase())} />
        </Field>
        <Field label={t('postCats.colOrder')}><input className="inp" type="number" min={0} max={999} value={order} onChange={(e) => setOrder(e.target.value)} /></Field>
      </div>
    </Dialog>
  );
}
