'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { MANUAL_LEAD_SOURCES, MANUAL_LEAD_STATUSES, TRACKS } from '@/shared/constants/enums';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { formatDateTime } from '@/shared/lib/format';
import { formatDateOnly, vnTodayIso } from '@/shared/lib/vn-date';
import { Button } from '@/shared/ui/button';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useListParams } from '@/features/admin/shared/application/use-list-params';
import { useSearchInput } from '@/features/admin/shared/application/use-search-input';
import { useSalesOptions } from '@/features/admin/shared/infrastructure/sales-options';
import { Can } from '@/features/admin/shared/ui/access';
import { DataTable, type ColumnDef } from '@/features/admin/shared/ui/data-table';
import { ExportButton } from '@/features/admin/shared/ui/export-button';
import { FilterSelect } from '@/features/admin/shared/ui/filter-select';
import { ListFooter } from '@/features/admin/shared/ui/list-footer';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { LeadStatusBadge } from '@/features/admin/shared/ui/status-badge';
import { ActionBanner, ActionToast, FilterChips, PageTabs, SearchToolbar, SectionHead, type ChipItem } from '@/features/admin/shared/ui/work-list';
import { dueInfo, LEAD_FILTER_KEYS, sourceKey, type LeadListItem, type LeadTab } from '../domain/lead-admin';
import { leadQuery, leadRepository, leadsKey } from '../infrastructure/lead.repository';
import { LeadDrawer } from './lead-drawer';
import { NewLeadDialog } from './new-lead-dialog';

/**
 * /admin/leads — tabs (đang chăm sóc / hôm nay / quá hẹn / chưa giao), status chips with counts, quick search +
 * advanced filters, detail drawer. Admins only see leads assigned to them (enforced by the API).
 */
export function LeadsView() {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const { session, can } = useAdminSession();
  const isSuper = !!session?.isSuperAdmin;
  const { params, page, set, setPage, clear } = useListParams(LEAD_FILTER_KEYS);
  const tab = (params.tab || 'all') as LeadTab;
  const [keyword, setKeyword] = useSearchInput(params.keyword, (v) => set({ keyword: v }));
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [done, setDone] = useState<{ id: string; code: string } | null>(null);
  const q = useQuery({ queryKey: [...leadsKey, params, page], queryFn: () => leadRepository.list(params, page), placeholderData: (p) => p });
  const sq = useQuery({ queryKey: [...leadsKey, 'summary', { ...params, status: '' }], queryFn: () => leadRepository.summary(params), placeholderData: (p) => p });
  const options = useSalesOptions();
  const today = vnTodayIso();
  const sum = sq.data;
  const advancedOn = !!(params.source || params.assigneeId || params.track || params.from || params.to);

  const tabs = [
    { key: 'all' as const, label: t('leads.tabAll'), count: sum?.tabs.all },
    { key: 'today' as const, label: t('leads.tabToday'), count: sum?.tabs.today },
    { key: 'late' as const, label: t('leads.tabLate'), count: sum?.tabs.late },
    ...(isSuper ? [{ key: 'unassigned' as const, label: t('leads.tabUnassigned'), count: sum?.tabs.unassigned }] : []),
  ];
  const chips: ChipItem[] = [
    { key: '', label: t('leads.chipAll'), count: MANUAL_LEAD_STATUSES.filter((s) => s !== 'LOST').reduce((n, s) => n + (sum?.statuses[s] ?? 0), 0) },
    ...MANUAL_LEAD_STATUSES.map((s) => ({ key: s, label: t(`leadStatus.${s}`), count: sum?.statuses[s] ?? 0, tone: s === 'NEW' ? ('hot' as const) : s === 'LOST' ? ('mute' as const) : undefined })),
  ];

  const banner = isSuper && (sum?.tabs.unassigned ?? 0) > 0
    ? <ActionBanner text={t('leads.bannerUnassigned', { n: sum!.tabs.unassigned })} action={t('leads.act')} onClick={() => set({ tab: 'unassigned', status: '' })} />
    : (sum?.tabs.late ?? 0) > 0
      ? <ActionBanner tone="bad" text={t('leads.bannerLate', { n: sum!.tabs.late })} action={t('leads.act')} onClick={() => set({ tab: 'late', status: '' })} />
      : null;

  const offset = ((q.data?.meta?.page ?? 1) - 1) * (q.data?.meta?.pageSize ?? 0);
  const columns: ColumnDef<LeadListItem, unknown>[] = [
    { id: 'no', header: t('leads.colNo'), meta: { className: 'muted small' }, cell: ({ row }) => offset + row.index + 1 },
    { id: 'lead', header: t('leads.colLead'), cell: ({ row }) => <><b>{row.original.fullName}</b><div className="xs muted">{row.original.phone}</div></> },
    { id: 'track', header: t('leads.colTrack'), meta: { className: 'small' }, cell: ({ row }) => <>{te(`track.${row.original.track}`)}<div className="xs muted">{te(`studyLevel.${row.original.studyLevel}`)}</div></> },
    { id: 'source', header: t('leads.colSource'), meta: { className: 'small' }, cell: ({ row }) => t(`leadSource.${sourceKey(row.original.source)}`) },
    { id: 'status', header: t('leads.colStatus'), cell: ({ row }) => <><LeadStatusBadge status={row.original.status} />{row.original.lostReason && <div className="xs muted">{row.original.lostReason}</div>}</> },
    { id: 'assignee', header: t('leads.colAssignee'), meta: { className: 'small' }, cell: ({ row }) => row.original.assignee?.fullName ?? <span className="badge b-warn">{t('leads.unassigned')}</span> },
    {
      id: 'next', header: t('leads.colNext'), meta: { className: 'small nowrap' }, cell: ({ row }) => {
        const due = dueInfo(row.original, today);
        return (
          <>
            {row.original.nextContactAt ? formatDateOnly(row.original.nextContactAt) : '—'}
            {due?.kind === 'late' && <div className="due bad">{t('leads.flagLate')}</div>}
            {due?.kind === 'overdue' && <div className="due bad">{t('leads.flagOverdue', { n: due.days })}</div>}
            {due?.kind === 'today' && <div className="due">{t('leads.dueToday')}</div>}
          </>
        );
      },
    },
    { id: 'created', header: t('leads.colCreated'), meta: { className: 'small muted nowrap' }, cell: ({ row }) => formatDateTime(row.original.createdAt) },
  ];

  const advanced = (
    <>
      <FilterSelect label={t('leads.source')} allLabel={t('common.all')} value={params.source} onChange={(v) => set({ source: v })}
        options={(['WEBSITE', ...MANUAL_LEAD_SOURCES] as const).map((s) => ({ value: s, label: t(`leadSource.${s}`) }))} />
      {isSuper && (
        <FilterSelect label={t('leads.assignee')} allLabel={t('common.all')} value={params.assigneeId} onChange={(v) => set({ assigneeId: v })}
          options={[{ value: 'none', label: t('leads.unassigned') }, ...(options.data?.staff ?? []).map((s) => ({ value: s.id, label: s.fullName }))]} />
      )}
      <FilterSelect label={t('leads.track')} allLabel={t('common.all')} value={params.track} onChange={(v) => set({ track: v })} options={TRACKS.map((s) => ({ value: s, label: te(`track.${s}`) }))} />
      <input className="inp" type="date" aria-label={t('common.fromDate')} value={params.from} onChange={(e) => set({ from: e.target.value })} />
      <input className="inp" type="date" aria-label={t('common.toDate')} value={params.to} onChange={(e) => set({ to: e.target.value })} />
      {advancedOn && <Button variant="outline" size="xs" onClick={() => set({ source: '', assigneeId: '', track: '', from: '', to: '' })}>{t('common.clearFilters')}</Button>}
    </>
  );

  return (
    <>
      {banner}
      <PageHeader title={t('leads.title')} crumb={t('leads.crumb')} actions={<>
        <Can access="lead:export"><ExportButton path={API_ROUTES.admin.leadsExport} query={leadQuery(params)} fallbackName="nko-leads.xlsx" /></Can>
        {can('lead:create') && <Button size="sm" onClick={() => setCreating(true)}><Plus className="i" aria-hidden /> {t('leads.create')}</Button>}
      </>} />
      <PageTabs label={t('leads.title')} items={tabs} value={tab} onChange={(k) => set({ tab: k === 'all' ? '' : k, status: '' })} />
      <div className="card panel">
        <SectionHead title={t('leads.listTitle')} count={q.data?.meta?.total} desc={isSuper ? t('leads.listDescSuper') : t('leads.listDescAdmin')} />
        <FilterChips label={t('leads.status')} items={chips} value={params.status} onChange={(k) => set({ status: k })} />
        <SearchToolbar value={keyword} onChange={setKeyword} placeholder={t('leads.searchPh')} advancedLabel={t('leads.advanced')} advanced={advanced} />
        <DataTable columns={columns} data={q.data?.data} loading={q.isPending} error={q.isError} onRetry={() => void q.refetch()} rowKey={(r) => r.id} onRowClick={(r) => setOpenId(r.id)}
          empty={{ title: t('common.emptyFiltered'), action: <Button size="xs" variant="outline" onClick={() => clear()}>{t('common.clearFilters')}</Button> }} />
        <ListFooter meta={q.data?.meta} onPage={setPage} />
        <div className="small muted" style={{ padding: '0 16px 14px' }}>{t('leads.footNote')}</div>
      </div>
      {openId && <LeadDrawer id={openId} onClose={() => setOpenId(null)} onConverted={(d) => { setOpenId(null); setDone(d); }} />}
      {creating && <NewLeadDialog onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); set({ tab: '', status: '' }); setOpenId(id); }} />}
      {done && <ActionToast message={t('leads.convDone', { code: done.code })} linkLabel={t('leads.openDossier')} href={ADMIN_ROUTES.dossier(done.id)} onDone={() => setDone(null)} />}
    </>
  );
}
