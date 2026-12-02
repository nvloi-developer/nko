'use client';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Edit3, Eye, Plus, Trash2 } from 'lucide-react';
import { permissionCode } from '@/shared/constants/permissions';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { Can } from '@/features/admin/shared/ui/access';
import { ConfirmDialog } from '@/features/admin/shared/ui/confirm-dialog';
import { DataTable, type ColumnDef } from '@/features/admin/shared/ui/data-table';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { Toggle } from '@/features/admin/shared/ui/toggle';
import { catalogFormSchema, nameOf, RESOURCE_OF, toFormValues, toPayload, type CatalogFormValues, type CatalogItem, type CatalogKind } from '../domain/catalog';
import { catalogKey, catalogRepository } from '../infrastructure/catalog.repository';

/** Majors / Regions: one screen, configured by kind (table + dialog form + confirm delete). */
export function CatalogView({ kind }: { kind: CatalogKind }) {
  const t = useTranslations('admin');
  const { can } = useAdminSession();
  const res = RESOURCE_OF[kind];
  const isMajor = kind === 'major';
  const [keyword, setKeyword] = useState('');
  const [editing, setEditing] = useState<CatalogItem | 'new' | null>(null);
  const [deleting, setDeleting] = useState<CatalogItem | null>(null);
  const q = useQuery({ queryKey: catalogKey(kind), queryFn: () => catalogRepository.list(kind) });
  const canUpdate = can(permissionCode(res, 'update'));

  const toggleActive = useAdminMutation((i: CatalogItem) => catalogRepository.update(kind, i.id, { ...toPayload(toFormValues(i, 0)), isActive: !i.isActive }), { success: t('common.saved'), invalidate: [catalogKey(kind)] });
  const remove = useAdminMutation((i: CatalogItem) => catalogRepository.remove(kind, i.id), {
    success: t('common.deleted'), invalidate: [catalogKey(kind)], onSuccess: () => setDeleting(null), errorText: (c) => (c.endsWith('_IN_USE') ? t('common.inUse') : undefined),
  });

  const rows = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    return (q.data ?? []).filter((i) => !k || i.key.includes(k) || i.translations.some((tr) => tr.name.toLowerCase().includes(k)));
  }, [q.data, keyword]);

  const columns: ColumnDef<CatalogItem, unknown>[] = [
    { id: 'key', header: t('catalog.colKey'), cell: ({ row }) => <code>{row.original.key}</code> },
    { id: 'vi', header: t('catalog.colVi'), cell: ({ row }) => <b>{nameOf(row.original, 'vi')}</b> },
    { id: 'ko', header: t('catalog.colKo'), cell: ({ row }) => nameOf(row.original, 'ko') || <span className="muted">—</span> },
    { id: 'en', header: t('catalog.colEn'), cell: ({ row }) => nameOf(row.original, 'en') || <span className="muted">—</span> },
    { id: 'schools', header: t('catalog.colSchools'), cell: ({ row }) => row.original.schoolCount },
    { id: 'order', header: t('common.order'), cell: ({ row }) => row.original.sortOrder },
    { id: 'active', header: t('catalog.colActive'), cell: ({ row }) => <Toggle checked={row.original.isActive} label={t('catalog.colActive')} disabled={!canUpdate || toggleActive.isPending} title={canUpdate ? undefined : t('common.noPermissionToEdit')} onChange={() => toggleActive.mutate(row.original)} /> },
    {
      id: 'actions', header: '', cell: ({ row }) => (
        <div className="row" style={{ gap: 4 }}>
          <Button variant="outline" size="xs" onClick={() => setEditing(row.original)}>{canUpdate ? <><Edit3 className="i" aria-hidden /> {t('common.edit')}</> : <><Eye className="i" aria-hidden /> {t('common.view')}</>}</Button>
          <Can access={permissionCode(res, 'delete')}><Button variant="outline" size="xs" style={{ color: 'var(--danger)' }} aria-label={t('common.delete')} onClick={() => setDeleting(row.original)}><Trash2 className="i" /></Button></Can>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={isMajor ? t('catalog.majorsTitle') : t('catalog.regionsTitle')} crumb={isMajor ? t('catalog.majorsCrumb') : t('catalog.regionsCrumb')}
        actions={<Can access={permissionCode(res, 'create')}><Button size="sm" onClick={() => setEditing('new')}><Plus className="i" aria-hidden /> {isMajor ? t('catalog.addMajor') : t('catalog.addRegion')}</Button></Can>} />
      <div className="card">
        {isMajor && <div className="filters"><input className="inp" type="search" placeholder={t('catalog.searchMajor')} aria-label={t('catalog.searchMajor')} style={{ minWidth: 240 }} value={keyword} onChange={(e) => setKeyword(e.target.value)} /></div>}
        <DataTable columns={columns} data={q.data ? rows : undefined} loading={q.isPending} error={q.isError} onRetry={() => void q.refetch()} rowKey={(r) => r.id}
          empty={keyword ? { title: t('common.emptyFiltered'), action: <Button size="xs" variant="outline" onClick={() => setKeyword('')}>{t('common.clearFilters')}</Button> } : undefined} />
      </div>
      {!isMajor && <p className="xs muted mt8">{t('catalog.regionsNote')}</p>}
      {editing && <CatalogFormDialog kind={kind} item={editing === 'new' ? null : editing} nextOrder={(q.data?.length ?? 0) + 1} readOnly={editing !== 'new' && !canUpdate} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)} title={t('catalog.deleteT', { name: deleting ? nameOf(deleting, 'vi') : '' })} description={t('catalog.deleteD')} loading={remove.isPending} onConfirm={() => deleting && remove.mutate(deleting)} />
    </>
  );
}

function CatalogFormDialog({ kind, item, nextOrder, readOnly, onClose }: { kind: CatalogKind; item: CatalogItem | null; nextOrder: number; readOnly: boolean; onClose: () => void }) {
  const t = useTranslations('admin');
  const isMajor = kind === 'major';
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<CatalogFormValues>({ resolver: zodResolver(catalogFormSchema(kind)), defaultValues: toFormValues(item, nextOrder) });
  const save = useAdminMutation((v: CatalogFormValues) => (item ? catalogRepository.update(kind, item.id, toPayload(v)) : catalogRepository.create(kind, toPayload(v))), {
    success: t('common.saved'), invalidate: [catalogKey(kind)], onSuccess: onClose,
  });
  const err = (m?: string) => (m ? (m === 'required' ? t('common.required') : t(`catalog.${m}` as 'catalog.errKeyMajor')) : undefined);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={isMajor ? t('catalog.dialogMajor') : t('catalog.dialogRegion')} closeLabel={t('common.close')}
      footer={readOnly ? undefined : <><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={save.isPending} onClick={handleSubmit((v) => save.mutate(v))}>{t('common.save')}</Button></>}>
      <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
        <fieldset disabled={readOnly} style={{ border: 0, padding: 0, margin: 0 }}>
          <Field label={isMajor ? t('catalog.keyMajor') : t('catalog.keyRegion')} error={err(errors.key?.message)}>
            <input className="inp" placeholder={isMajor ? t('catalog.keyMajorPh') : t('catalog.keyRegionPh')} {...register('key', { onChange: (e) => { if (!isMajor) setValue('key', String(e.target.value).toUpperCase()); } })} style={{ fontFamily: 'monospace' }} />
          </Field>
          <Field label={t('catalog.nameVi')} error={err(errors.vi?.message)}><input className="inp" {...register('vi')} /></Field>
          <Field label={t('catalog.nameKo')}><input className="inp" lang="ko" {...register('ko')} /></Field>
          <Field label={t('catalog.nameEn')}><input className="inp" lang="en" {...register('en')} /></Field>
          <div className="f2">
            <Field label={t('common.order')}><input className="inp" type="number" min={0} {...register('sortOrder')} /></Field>
            <div className="field"><span className="field-label">{t('catalog.isActive')}</span><Toggle checked={watch('isActive')} label={t('catalog.isActive')} disabled={readOnly} onChange={(v) => setValue('isActive', v, { shouldDirty: true })} /></div>
          </div>
          <button type="submit" hidden />
        </fieldset>
      </form>
    </Dialog>
  );
}
