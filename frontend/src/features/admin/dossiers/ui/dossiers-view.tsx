'use client';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Link2 } from 'lucide-react';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { DOSSIER_PHASES, INTAKE_MONTHS, TRACKS } from '@/shared/constants/enums';
import { DOSSIER_STALE_DAYS } from '@/shared/constants/limits';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { daysSince } from '@/shared/lib/vn-date';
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
import { ActionBanner, FilterChips, PageTabs, SearchToolbar, SectionHead, type ChipItem } from '@/features/admin/shared/ui/work-list';
import { DOSSIER_FILTER_KEYS, formatIntake, isClosed, type DossierListItem, type DossierTab } from '../domain/dossier-admin';
import { dossierQuery, dossierRepository, dossiersKey, useDossierStatuses } from '../infrastructure/dossier.repository';
import { DossierFlags, DossierStatusBadge, MiniBar } from './dossier-bits';

/** /admin/dossiers — tabs (đang xử lý / bổ sung / tạm hoãn / quá 7 ngày / đã đóng), phase chips, search, advanced filters. */
export function DossiersView() {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const router = useRouter();
  const { session } = useAdminSession();
  const isSuper = !!session?.isSuperAdmin;
  const { params, page, set, setPage, clear } = useListParams(DOSSIER_FILTER_KEYS);
  const tab = (params.tab || 'open') as DossierTab;
  const [keyword, setKeyword] = useSearchInput(params.keyword, (v) => set({ keyword: v }));
  const q = useQuery({ queryKey: [...dossiersKey, params, page], queryFn: () => dossierRepository.list(params, page), placeholderData: (p) => p });
  const sq = useQuery({ queryKey: [...dossiersKey, 'summary', { ...params, phase: '' }], queryFn: () => dossierRepository.summary(params), placeholderData: (p) => p });
  const statuses = useDossierStatuses();
  const options = useSalesOptions();
  const sum = sq.data;
  const advancedOn = !!(params.track || params.statusId || params.assigneeId || params.intakeYear || params.intakeMonth);

  const tabs = (['open', 'need', 'hold', 'stale', 'closed'] as const).map((k) => ({
    key: k, label: t(`dossiers.tab${k.charAt(0).toUpperCase()}${k.slice(1)}` as 'dossiers.tabOpen'), count: sum?.tabs[k],
  }));
  const phaseTotal = Object.values(sum?.phases ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  const chips: ChipItem[] = [
    { key: '', label: t('leads.chipAll'), count: phaseTotal },
    ...DOSSIER_PHASES.filter((p) => (sum?.phases[p] ?? 0) > 0 || params.phase === p).map((p) => ({ key: p, label: `${p} · ${t(`phase.${p}`)}`, count: sum?.phases[p] ?? 0 })),
  ];
  const banner = (sum?.tabs.stale ?? 0) > 0
    ? <ActionBanner tone="bad" text={t('dossiers.bannerStale', { n: sum!.tabs.stale })} action={t('leads.act')} onClick={() => set({ tab: 'stale', phase: '' })} />
    : (sum?.tabs.need ?? 0) > 0
      ? <ActionBanner text={t('dossiers.bannerNeed', { n: sum!.tabs.need })} action={t('leads.act')} onClick={() => set({ tab: 'need', phase: '' })} />
      : null;

  const offset = ((q.data?.meta?.page ?? 1) - 1) * (q.data?.meta?.pageSize ?? 0);
  const columns: ColumnDef<DossierListItem, unknown>[] = [
    { id: 'no', header: t('dossiers.colNo'), meta: { className: 'muted small' }, cell: ({ row }) => offset + row.index + 1 },
    {
      id: 'code', header: t('dossiers.colCode'), meta: { className: 'nowrap' }, cell: ({ row }) => (
        <><b className="lnk">{row.original.code}</b>{row.original.previous && <div className="xs muted"><Link2 className="i" style={{ width: 12, height: 12 }} aria-hidden /> {t('dossiers.linkedFrom', { code: row.original.previous.code })}</div>}</>
      ),
    },
    { id: 'student', header: t('dossiers.colStudent'), cell: ({ row }) => <><b>{row.original.fullName}</b><div className="xs muted">{row.original.phone}</div></> },
    { id: 'track', header: t('dossiers.colTrack'), meta: { className: 'small' }, cell: ({ row }) => <>{te(`track.${row.original.track}`)}<div className="xs muted">{te(`studyLevel.${row.original.studyLevel}`)}</div></> },
    {
      id: 'school', header: t('dossiers.colSchool'), meta: { className: 'small' }, cell: ({ row }) => {
        const intake = formatIntake(row.original.intakeYear, row.original.intakeMonth);
        return <>{row.original.school?.name ?? t('dossiers.noSchool')}{intake && <div className="xs muted">{t('dossiers.intake', { v: intake })}</div>}</>;
      },
    },
    {
      id: 'status', header: t('dossiers.colStatus'), cell: ({ row }) => (
        <>
          <DossierStatusBadge statuses={statuses.data} statusId={row.original.statusId} withdrawn={!!row.original.withdrawnAt} />
          {!isClosed(row.original) && <MiniBar statuses={statuses.data} track={row.original.track} statusId={row.original.statusId} />}
          <div><DossierFlags d={row.original} small /></div>
        </>
      ),
    },
    { id: 'assignee', header: t('dossiers.colAssignee'), meta: { className: 'small' }, cell: ({ row }) => row.original.assignee?.fullName ?? <span className="badge b-warn">{t('leads.unassigned')}</span> },
    {
      id: 'updated', header: t('dossiers.colUpdated'), meta: { className: 'small nowrap' }, cell: ({ row }) => {
        const n = daysSince(row.original.statusChangedAt);
        return <>{n === 0 ? t('dossiers.today') : t('dossiers.daysAgo', { n })}{n > DOSSIER_STALE_DAYS && !isClosed(row.original) && <div className="due bad">{t('dossiers.stale', { n })}</div>}</>;
      },
    },
  ];

  const year = new Date().getFullYear();
  const advanced = (
    <>
      <FilterSelect label={t('leads.track')} allLabel={t('common.all')} value={params.track} onChange={(v) => set({ track: v })} options={TRACKS.map((s) => ({ value: s, label: te(`track.${s}`) }))} />
      <FilterSelect label={t('dossiers.fStatus')} allLabel={t('common.all')} value={params.statusId} onChange={(v) => set({ statusId: v })}
        options={(statuses.data ?? []).filter((s) => !s.isHidden).map((s) => ({ value: s.id, label: s.name }))} />
      {isSuper && (
        <FilterSelect label={t('leads.assignee')} allLabel={t('common.all')} value={params.assigneeId} onChange={(v) => set({ assigneeId: v })}
          options={[{ value: 'none', label: t('leads.unassigned') }, ...(options.data?.staff ?? []).map((s) => ({ value: s.id, label: s.fullName }))]} />
      )}
      <FilterSelect label={t('dossiers.fYear')} allLabel={t('common.all')} value={params.intakeYear} onChange={(v) => set({ intakeYear: v })}
        options={[year - 1, year, year + 1, year + 2].map((y) => ({ value: String(y), label: String(y) }))} />
      <FilterSelect label={t('dossiers.fMonth')} allLabel={t('common.all')} value={params.intakeMonth} onChange={(v) => set({ intakeMonth: v })}
        options={INTAKE_MONTHS.map((m) => ({ value: m, label: t(`intakeMonth.${m}`) }))} />
      {advancedOn && <Button variant="outline" size="xs" onClick={() => set({ track: '', statusId: '', assigneeId: '', intakeYear: '', intakeMonth: '' })}>{t('common.clearFilters')}</Button>}
    </>
  );

  return (
    <>
      {banner}
      <PageHeader title={t('dossiers.title')} crumb={t('dossiers.crumb')}
        actions={<Can access="dossier:export"><ExportButton path={API_ROUTES.admin.dossiersExport} query={dossierQuery(params)} fallbackName="nko-ho-so.xlsx" /></Can>} />
      <PageTabs label={t('dossiers.title')} items={tabs} value={tab} onChange={(k) => set({ tab: k === 'open' ? '' : k, phase: '' })} />
      <div className="card panel">
        <SectionHead title={t('dossiers.listTitle')} count={q.data?.meta?.total} desc={t('dossiers.listDesc')} />
        <FilterChips label={t('dossiers.colStatus')} items={chips} value={params.phase} onChange={(k) => set({ phase: k })} />
        <SearchToolbar value={keyword} onChange={setKeyword} placeholder={t('dossiers.searchPh')} advancedLabel={t('leads.advanced')} advanced={advanced} />
        <DataTable columns={columns} data={q.data?.data} loading={q.isPending} error={q.isError} onRetry={() => void q.refetch()} rowKey={(r) => r.id}
          onRowClick={(r) => router.push(ADMIN_ROUTES.dossier(r.id))}
          empty={{ title: t('dossiers.empty'), action: <Button size="xs" variant="outline" onClick={() => clear()}>{t('common.clearFilters')}</Button> }} />
        <ListFooter meta={q.data?.meta} onPage={setPage} />
      </div>
    </>
  );
}
