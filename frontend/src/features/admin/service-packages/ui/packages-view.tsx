'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Edit3, Eye, Plus, Trash2 } from 'lucide-react';
import { TRACKS, type Track } from '@/shared/constants/enums';
import { Button } from '@/shared/ui/button';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { Can } from '@/features/admin/shared/ui/access';
import { ConfirmDialog } from '@/features/admin/shared/ui/confirm-dialog';
import { DataTable, type ColumnDef } from '@/features/admin/shared/ui/data-table';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { Toggle } from '@/features/admin/shared/ui/toggle';
import { moveItem } from '@/features/admin/shared/ui/sortable-list';
import { recordToPayload, type AdminServicePackage } from '../domain/package-form';
import { packageRepository, packagesKey } from '../infrastructure/package.repository';
import { PackageDialog } from './package-dialog';

const viName = (p: AdminServicePackage) => p.translations.find((t) => t.locale === 'vi')?.name ?? p.code;

/** /admin/service-packages — tab per track, toggles, ↑↓ order, dialog form (no prices in v1). */
export function PackagesView() {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const qc = useQueryClient();
  const { can } = useAdminSession();
  const canUpdate = can('service_package:update');
  const [track, setTrack] = useState<Track>('STUDY_FROM_VN');
  const [editing, setEditing] = useState<AdminServicePackage | 'new' | null>(null);
  const [deleting, setDeleting] = useState<AdminServicePackage | null>(null);
  const q = useQuery({ queryKey: packagesKey(track), queryFn: () => packageRepository.list(track) });
  const list = q.data ?? [];

  const patch = useAdminMutation(({ p, change }: { p: AdminServicePackage; change: Partial<AdminServicePackage> }) => packageRepository.update(p.id, recordToPayload(p, change)), { success: t('common.saved'), invalidate: [packagesKey(track)] });
  /** Reorder = renumber sortOrder 1..n and PATCH only the rows that moved. */
  const reorder = useAdminMutation(async (next: AdminServicePackage[]) => {
    const changed = next.map((p, i) => ({ p, order: i + 1 })).filter(({ p, order }) => p.sortOrder !== order);
    await Promise.all(changed.map(({ p, order }) => packageRepository.update(p.id, recordToPayload(p, { sortOrder: order }))));
  }, { success: t('packages.reordered'), invalidate: [packagesKey(track)] });
  const remove = useAdminMutation((p: AdminServicePackage) => packageRepository.remove(p.id), { success: t('common.deleted'), invalidate: [packagesKey(track)], onSuccess: () => setDeleting(null) });

  const move = (from: number, to: number) => {
    const next = moveItem(list, from, to);
    qc.setQueryData(packagesKey(track), next);
    reorder.mutate(next);
  };

  const columns: ColumnDef<AdminServicePackage, unknown>[] = [
    {
      id: 'order', header: '', meta: { thStyle: { width: 70 } }, cell: ({ row }) => canUpdate ? (
        <span className="row" style={{ gap: 2 }}>
          <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} aria-label={t('common.moveUp')} disabled={row.index === 0 || reorder.isPending} onClick={() => move(row.index, row.index - 1)}><ArrowUp className="i" /></button>
          <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} aria-label={t('common.moveDown')} disabled={row.index === list.length - 1 || reorder.isPending} onClick={() => move(row.index, row.index + 1)}><ArrowDown className="i" /></button>
        </span>
      ) : <span className="muted">{row.index + 1}</span>,
    },
    { id: 'name', header: t('packages.colPackage'), cell: ({ row }) => <><b>{viName(row.original)}</b>{row.original.isHighlighted && <> <span className="badge b-brand">{row.original.translations.find((x) => x.locale === 'vi')?.badge || t('packages.popular')}</span></>}</> },
    { id: 'code', header: t('common.code'), cell: ({ row }) => <code>{row.original.code}</code> },
    { id: 'items', header: t('packages.colItems'), cell: ({ row }) => t('packages.itemsCount', { n: row.original.items.length }) },
    { id: 'hl', header: t('packages.colHighlighted'), cell: ({ row }) => <Toggle checked={row.original.isHighlighted} label={t('packages.colHighlighted')} disabled={!canUpdate || patch.isPending} onChange={(v) => patch.mutate({ p: row.original, change: { isHighlighted: v } })} /> },
    { id: 'pub', header: t('packages.colPublished'), cell: ({ row }) => <Toggle checked={row.original.isPublished} label={t('packages.colPublished')} disabled={!canUpdate || patch.isPending} onChange={(v) => patch.mutate({ p: row.original, change: { isPublished: v } })} /> },
    {
      id: 'actions', header: '', cell: ({ row }) => (
        <div className="row" style={{ gap: 4 }}>
          <Button variant="outline" size="xs" onClick={() => setEditing(row.original)}>{canUpdate ? <><Edit3 className="i" aria-hidden /> {t('common.edit')}</> : <><Eye className="i" aria-hidden /> {t('common.view')}</>}</Button>
          <Can access="service_package:delete"><Button variant="outline" size="xs" style={{ color: 'var(--danger)' }} aria-label={t('common.delete')} onClick={() => setDeleting(row.original)}><Trash2 className="i" /></Button></Can>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('packages.title')} crumb={t('packages.crumb')} actions={<Can access="service_package:create"><Button size="sm" onClick={() => setEditing('new')}><Plus className="i" aria-hidden /> {t('packages.add')}</Button></Can>} />
      <div className="seg" role="tablist" style={{ margin: '0 0 14px' }}>
        {TRACKS.map((x) => <a key={x} role="tab" tabIndex={0} aria-selected={track === x} className={track === x ? 'on' : undefined} onClick={() => setTrack(x)} onKeyDown={(e) => e.key === 'Enter' && setTrack(x)}>{te(`track.${x}`)}</a>)}
      </div>
      <div className="card">
        <DataTable columns={columns} data={q.data} loading={q.isPending} error={q.isError} onRetry={() => void q.refetch()} rowKey={(r) => r.id} empty={{ title: t('packages.empty') }} />
      </div>
      <p className="xs muted mt8">{t('packages.note')}</p>
      {editing && <PackageDialog item={editing === 'new' ? null : editing} track={track} nextOrder={list.length + 1} readOnly={editing !== 'new' && !canUpdate} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)} title={t('packages.deleteT', { name: deleting ? viName(deleting) : '' })} description={t('packages.deleteD')} loading={remove.isPending} onConfirm={() => deleting && remove.mutate(deleting)} />
    </>
  );
}
