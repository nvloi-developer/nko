'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { LEAD_SOURCES, LEAD_STATUSES, TRACKS } from '@/shared/constants/enums';
import { formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { useListParams } from '@/features/admin/shared/application/use-list-params';
import { Can } from '@/features/admin/shared/ui/access';
import { DataTable, type ColumnDef } from '@/features/admin/shared/ui/data-table';
import { ExportButton } from '@/features/admin/shared/ui/export-button';
import { FilterSelect } from '@/features/admin/shared/ui/filter-select';
import { ListFooter } from '@/features/admin/shared/ui/list-footer';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { LeadStatusBadge } from '@/features/admin/shared/ui/status-badge';
import { useSearchInput } from '@/features/admin/shared/application/use-search-input';
import { interestLabel, LEAD_FILTER_KEYS, visaLabel, type LeadListItem } from '../domain/lead-admin';
import { leadQuery, leadRepository, leadsKey } from '../infrastructure/lead.repository';
import { LeadDrawer } from './lead-drawer';

/** /admin/leads — server filters on the URL, merged-lead badge, detail drawer, Excel export of the filter. */
export function LeadsView() {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const { params, page, set, setPage, clear, active } = useListParams(LEAD_FILTER_KEYS);
  const [keyword, setKeyword] = useSearchInput(params.keyword, (v) => set({ keyword: v }));
  const [openId, setOpenId] = useState<string | null>(null);
  const q = useQuery({ queryKey: [...leadsKey, params, page], queryFn: () => leadRepository.list(params, page), placeholderData: (p) => p });

  const columns: ColumnDef<LeadListItem, unknown>[] = [
    { id: 'time', header: t('leads.colTime'), meta: { className: 'small' }, cell: ({ row }) => <>{formatDateTime(row.original.lastInterestAt)}<div className="xs muted">{formatDateTime(row.original.createdAt)}</div></> },
    { id: 'name', header: t('leads.colName'), cell: ({ row }) => <b>{row.original.fullName}</b> },
    { id: 'phone', header: t('leads.colPhone'), cell: ({ row }) => row.original.phone },
    { id: 'track', header: t('leads.colTrack'), meta: { className: 'small' }, cell: ({ row }) => te(`track.${row.original.track}`) },
    { id: 'level', header: t('leads.colLevel'), meta: { className: 'small' }, cell: ({ row }) => `${te(`studyLevel.${row.original.studyLevel}`)} · ${visaLabel(row.original.visaType)}` },
    {
      id: 'interest', header: t('leads.colInterest'), meta: { className: 'small' }, cell: ({ row }) => (
        <>{interestLabel(row.original.latestInterest) ?? t('leads.general')}{row.original.interestCount > 1 && <> <span className="badge b-brand" title={t('leads.requestsTitle', { n: row.original.interestCount })}>{t('leads.requests', { n: row.original.interestCount })}</span></>}</>
      ),
    },
    { id: 'source', header: t('leads.colSource'), meta: { className: 'small' }, cell: ({ row }) => t(`leadSource.${row.original.latestInterest?.source ?? row.original.source}`) },
    { id: 'status', header: t('leads.colStatus'), cell: ({ row }) => <LeadStatusBadge status={row.original.status} /> },
  ];

  return (
    <>
      <PageHeader title={t('leads.title')} crumb={t('leads.crumb')} actions={<Can access="lead:export"><ExportButton path={API_ROUTES.admin.leadsExport} query={leadQuery(params)} fallbackName="nko-leads.xlsx" /></Can>} />
      <div className="card">
        <div className="filters">
          <input className="inp" type="search" placeholder={t('leads.searchPh')} aria-label={t('leads.searchPh')} style={{ minWidth: 200 }} value={keyword} onChange={(e) => setKeyword(e.target.value)} />
          <FilterSelect label={t('leads.status')} allLabel={t('common.all')} value={params.status} onChange={(v) => set({ status: v })} options={LEAD_STATUSES.map((s) => ({ value: s, label: t(`leadStatus.${s}`) }))} />
          <FilterSelect label={t('leads.track')} allLabel={t('common.all')} value={params.track} onChange={(v) => set({ track: v })} options={TRACKS.map((s) => ({ value: s, label: te(`track.${s}`) }))} />
          <FilterSelect label={t('leads.source')} allLabel={t('common.all')} value={params.source} onChange={(v) => set({ source: v })} options={LEAD_SOURCES.map((s) => ({ value: s, label: t(`leadSource.${s}`) }))} />
          <input className="inp" type="date" aria-label={t('common.fromDate')} value={params.from} onChange={(e) => set({ from: e.target.value })} />
          <input className="inp" type="date" aria-label={t('common.toDate')} value={params.to} onChange={(e) => set({ to: e.target.value })} />
          {active && <Button variant="outline" size="xs" onClick={() => clear()}>{t('common.clearFilters')}</Button>}
        </div>
        <DataTable columns={columns} data={q.data?.data} loading={q.isPending} error={q.isError} onRetry={() => void q.refetch()} rowKey={(r) => r.id} onRowClick={(r) => setOpenId(r.id)}
          empty={active ? { title: t('common.emptyFiltered'), action: <Button size="xs" variant="outline" onClick={() => clear()}>{t('common.clearFilters')}</Button> } : undefined} />
        <ListFooter meta={q.data?.meta} onPage={setPage} />
      </div>
      {openId && <LeadDrawer id={openId} onClose={() => setOpenId(null)} />}
    </>
  );
}
