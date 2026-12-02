'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import { AUDIT_ACTIONS } from '@/shared/constants/enums';
import { formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { useListParams } from '@/features/admin/shared/application/use-list-params';
import { DataTable, type ColumnDef } from '@/features/admin/shared/ui/data-table';
import { Drawer } from '@/features/admin/shared/ui/drawer';
import { FilterSelect } from '@/features/admin/shared/ui/filter-select';
import { ListFooter } from '@/features/admin/shared/ui/list-footer';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { ACTION_TONE, AUDIT_FILTER_KEYS, AUDIT_RESOURCES, diffRows, isAuditResource, type AuditLogRow } from '../domain/audit-log';
import { auditKey, auditLogRepository } from '../infrastructure/audit-log.repository';

/** /admin/audit-logs — append-only history with filters and a before → after drawer. */
export function AuditLogsView() {
  const t = useTranslations('admin');
  const { params, page, set, setPage, clear, active } = useListParams(AUDIT_FILTER_KEYS);
  const [open, setOpen] = useState<AuditLogRow | null>(null);
  const q = useQuery({ queryKey: [...auditKey, params, page], queryFn: () => auditLogRepository.list(params, page), placeholderData: (p) => p });
  const resLabel = (r: string) => (isAuditResource(r) ? t(`audit.resources.${r}`) : r);

  const columns: ColumnDef<AuditLogRow, unknown>[] = [
    { id: 'time', header: t('audit.colTime'), meta: { className: 'small' }, cell: ({ row }) => formatDateTime(row.original.createdAt) },
    { id: 'actor', header: t('audit.colActor'), meta: { className: 'small' }, cell: ({ row }) => row.original.actorEmail ?? t('audit.system') },
    { id: 'action', header: t('audit.colAction'), cell: ({ row }) => <span className={`badge ${ACTION_TONE[row.original.action]}`}>{row.original.action}</span> },
    { id: 'target', header: t('audit.colTarget'), meta: { className: 'small' }, cell: ({ row }) => <><code>{resLabel(row.original.resource)}</code>{row.original.resourceId && <span className="muted"> · {row.original.resourceId.slice(0, 8)}</span>}</> },
    { id: 'summary', header: t('audit.colSummary'), cell: ({ row }) => row.original.summary },
    { id: 'diff', header: '', cell: ({ row }) => row.original.changes && <Button variant="outline" size="xs" onClick={() => setOpen(row.original)}><Eye className="i" aria-hidden /> {t('audit.diff')}</Button> },
  ];

  return (
    <>
      <PageHeader title={t('audit.title')} crumb={t('audit.crumb')} />
      <div className="card">
        <div className="filters">
          <FilterSelect label={t('audit.actor')} allLabel={t('common.all')} value={params.actorId} onChange={(v) => set({ actorId: v })} options={(q.data?.actors ?? []).map((a) => ({ value: a.id, label: a.email }))} />
          <FilterSelect label={t('audit.resource')} allLabel={t('common.all')} value={params.resource} onChange={(v) => set({ resource: v })} options={AUDIT_RESOURCES.map((r) => ({ value: r, label: t(`audit.resources.${r}`) }))} />
          <FilterSelect label={t('audit.action')} allLabel={t('common.all')} value={params.action} onChange={(v) => set({ action: v })} options={AUDIT_ACTIONS.map((a) => ({ value: a, label: a }))} />
          <input className="inp" type="date" aria-label={t('common.fromDate')} value={params.from} onChange={(e) => set({ from: e.target.value })} />
          <input className="inp" type="date" aria-label={t('common.toDate')} value={params.to} onChange={(e) => set({ to: e.target.value })} />
          {active && <Button variant="outline" size="xs" onClick={clear}>{t('common.clearFilters')}</Button>}
        </div>
        <DataTable columns={columns} data={q.data?.rows} loading={q.isPending} error={q.isError} onRetry={() => void q.refetch()} rowKey={(r) => r.id}
          empty={active ? { title: t('common.emptyFiltered'), action: <Button size="xs" variant="outline" onClick={clear}>{t('common.clearFilters')}</Button> } : undefined} />
        <ListFooter meta={q.data?.meta} onPage={setPage} />
      </div>
      <p className="xs muted mt8">{t('audit.note')}</p>
      {open && (
        <Drawer open onOpenChange={(v) => !v && setOpen(null)} title={t('audit.drawerTitle')} closeLabel={t('common.close')}>
          <dl className="kv">
            <dt>{t('audit.colTime')}</dt><dd>{formatDateTime(open.createdAt)}</dd>
            <dt>{t('audit.colActor')}</dt><dd>{open.actorEmail ?? t('audit.system')}</dd>
            <dt>{t('audit.colAction')}</dt><dd>{open.action}</dd>
            <dt>{t('audit.colTarget')}</dt><dd>{resLabel(open.resource)}{open.resourceId ? ` · ${open.resourceId}` : ''}</dd>
            {open.ipAddress && <><dt>{t('audit.ip')}</dt><dd>{open.ipAddress}</dd></>}
          </dl>
          <b className="small mt24" style={{ display: 'block' }}>{t('audit.beforeAfter')}</b>
          {diffRows(open.changes).length ? (
            <div className="diff-box mt8">{diffRows(open.changes).map((d) => <div key={d.field}><b>{d.field}</b>: <span className="rm">{d.before}</span> → <span className="ad">{d.after}</span></div>)}</div>
          ) : <p className="small muted mt8">{t('audit.noDiff')}</p>}
        </Drawer>
      )}
    </>
  );
}
