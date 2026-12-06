'use client';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Pin, Plus, UserRound } from 'lucide-react';
import { LOCALES } from '@/shared/config/i18n';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { formatDateTime, formatNumber } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useListParams } from '@/features/admin/shared/application/use-list-params';
import { useSearchInput } from '@/features/admin/shared/application/use-search-input';
import { Can } from '@/features/admin/shared/ui/access';
import { DataTable, type ColumnDef } from '@/features/admin/shared/ui/data-table';
import { FilterSelect } from '@/features/admin/shared/ui/filter-select';
import { ListFooter } from '@/features/admin/shared/ui/list-footer';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { ActionBanner, PageTabs, SearchToolbar } from '@/features/admin/shared/ui/work-list';
import { categoryName, editState, isPostTab, POST_TABS, statusBadge, type AdminPostListItem, type PostTab } from '../domain/post-admin';
import { postKeys, postRepository } from '../infrastructure/post.repository';
import { AuthorProfileButton } from './author-profile-dialog';

const KEYS = ['tab', 'q', 'categoryId'] as const;

/** /admin/posts — tabs by workflow state with counts, action banner, KPIs (super_admin), search + category filter. */
export function PostsView() {
  const t = useTranslations('admin');
  const router = useRouter();
  const { session } = useAdminSession();
  const isSuper = !!session?.isSuperAdmin;
  const { params, page, set, setPage } = useListParams(KEYS);
  const tab: PostTab = isPostTab(params.tab) ? params.tab : isSuper ? 'IN_REVIEW' : 'DRAFT';
  const [q, setQ] = useSearchInput(params.q, (v) => set({ q: v }));
  const query = { tab, q: params.q, categoryId: params.categoryId, page };
  const list = useQuery({ queryKey: postKeys.list(query), queryFn: () => postRepository.list(query), placeholderData: (prev) => prev });
  const cats = useQuery({ queryKey: postKeys.categories, queryFn: postRepository.categories, staleTime: 5 * 60_000 });
  const counts = list.data?.counts;
  const kpis = list.data?.kpis;
  const intl = 'vi-VN';
  const stageText = (s: number[]) => (s.length ? s.map((n) => t('posts.stageN', { n })).join(', ') : t('posts.general'));

  const columns: ColumnDef<AdminPostListItem, unknown>[] = [
    { id: 'no', header: t('posts.colNo'), meta: { thStyle: { width: 56 }, className: 'mono' }, cell: ({ row }) => (page - 1) * 20 + row.index + 1 },
    {
      id: 'title', header: t('posts.colTitle'), cell: ({ row }) => {
        const p = row.original;
        return (
          <>
            <b style={{ color: 'var(--heading)' }}>{p.isPinned && <Pin className="i" style={{ width: 14, height: 14, marginRight: 4, color: 'var(--brand)', display: 'inline', verticalAlign: '-2px' }} aria-label={t('posts.pinned')} />}{p.title}</b>
            <div className="row wrapf" style={{ gap: 8, marginTop: 4 }}>
              <span className="langdots">{LOCALES.map((l) => <span key={l} className={p.locales.includes(l) ? 'on' : undefined}>{l.toUpperCase()}</span>)}</span>
              <span className="xs muted">{p.categoryName}</span>
              {p.status === 'PUBLISHED' && p.revisionStatus && <span className="badge b-info" style={{ fontSize: 10.5 }}>{t('posts.revisionBadge')}</span>}
            </div>
            {p.reviewNote && editState(p).endsWith('RETURNED') && <div className="xs" style={{ color: 'var(--danger)', marginTop: 4 }}>{t('posts.noteLine', { note: p.reviewNote })}</div>}
          </>
        );
      },
    },
    ...(isSuper ? [{ id: 'author', header: t('posts.colAuthor'), cell: ({ row }: { row: { original: AdminPostListItem } }) => <span className="small">{row.original.author.name}</span> }] : []),
    { id: 'stages', header: t('posts.colStages'), cell: ({ row }) => <span className="small">{stageText(row.original.stages)}</span> },
    {
      id: 'status', header: t('posts.colStatus'), cell: ({ row }) => {
        const p = row.original;
        const b = statusBadge(editState(p));
        return (
          <>
            <span className={`badge ${b.tone}`}>{t(`posts.status.${b.key}`)}</span>
            {b.key === 'SCHEDULED' && p.scheduledAt && <div className="xs muted">{formatDateTime(p.scheduledAt)}</div>}
            {b.key === 'IN_REVIEW' && p.submittedAt && <div className="xs muted">{t('posts.sentAt', { at: formatDateTime(p.submittedAt) })}</div>}
          </>
        );
      },
    },
    ...(tab === 'PUBLISHED'
      ? ([
        { id: 'views', header: t('posts.colViews'), meta: { className: 'mono' }, cell: ({ row }) => formatNumber(row.original.views30d, intl) },
        { id: 'leads', header: t('posts.colLeads'), meta: { className: 'mono' }, cell: ({ row }) => row.original.leads30d },
        { id: 'helpful', header: t('posts.colHelpful'), meta: { className: 'mono' }, cell: ({ row }) => (row.original.helpfulPct == null ? '—' : `${row.original.helpfulPct}%`) },
      ] as ColumnDef<AdminPostListItem, unknown>[])
      : ([{ id: 'updated', header: t('posts.colUpdated'), cell: ({ row }) => <span className="small">{formatDateTime(row.original.updatedAt)}</span> }] as ColumnDef<AdminPostListItem, unknown>[])),
  ];

  const pct = (v: number | null) => (v == null ? '—' : String(v).replace('.', ','));
  return (
    <>
      <PageHeader
        title={isSuper ? t('posts.titleSuper') : t('posts.titleMine')}
        crumb={t('posts.crumb')}
        actions={<>
          <AuthorProfileButton />
          <Can access="post:create"><Button size="sm" onClick={() => router.push(ADMIN_ROUTES.postNew)}><Plus className="i" aria-hidden /> {t('posts.new')}</Button></Can>
        </>}
      />
      {isSuper && !!counts?.IN_REVIEW && tab !== 'IN_REVIEW' && (
        <ActionBanner text={<><b>{t('posts.bannerReviewB', { n: counts.IN_REVIEW })}</b> {t('posts.bannerReview')}</>} action={t('posts.bannerReviewGo')} onClick={() => set({ tab: 'IN_REVIEW' })} />
      )}
      {!isSuper && !!counts?.RETURNED && tab !== 'RETURNED' && (
        <ActionBanner tone="bad" text={<><b>{t('posts.bannerReturnedB', { n: counts.RETURNED })}</b> {t('posts.bannerReturned')}</>} action={t('posts.bannerReturnedGo')} onClick={() => set({ tab: 'RETURNED' })} />
      )}
      {isSuper && kpis && (
        <div className="kpis mt16">
          <div className="card"><small>{t('posts.kpiReads')}</small><b>{formatNumber(kpis.reads, intl)}</b><span className="d">{t('posts.kpiReadsD', { n: counts?.PUBLISHED ?? 0 })}</span></div>
          <div className="card"><small>{t('posts.kpiLeads')}</small><b>{formatNumber(kpis.leads, intl)}</b><span className="d">{t('posts.kpi30d')}</span></div>
          <div className="card"><small>{t('posts.kpiRate')}</small><b>{pct(kpis.leadsPer100Readers)}</b><span className="d">{t('posts.kpiRateD')}</span></div>
          <div className="card"><small>{t('posts.kpiOnward')}</small><b>{kpis.onwardRate == null ? '—' : `${kpis.onwardRate}%`}</b><span className="d">{t('posts.kpiOnwardD')}</span></div>
        </div>
      )}
      <div className="mt16">
        <PageTabs label={t('posts.tabsLabel')} value={tab} onChange={(k) => set({ tab: k })}
          items={POST_TABS.map((k) => ({ key: k, label: t(`posts.tab.${k}`), count: counts?.[k] }))} />
        <div className="card" style={{ borderTopLeftRadius: 0 }}>
          <SearchToolbar value={q} onChange={setQ} placeholder={t('posts.searchPh')}
            actions={<FilterSelect label={t('posts.colCategory')} allLabel={t('posts.allCategories')} value={params.categoryId} onChange={(v) => set({ categoryId: v })}
              options={(cats.data ?? []).map((c) => ({ value: c.id, label: categoryName(c) }))} />} />
          <DataTable columns={columns} data={list.data?.data} loading={list.isPending} error={list.isError} onRetry={() => void list.refetch()}
            rowKey={(r) => r.id} onRowClick={(r) => router.push(ADMIN_ROUTES.post(r.id))}
            empty={{ title: t('posts.empty') }} />
          <ListFooter meta={list.data?.meta} onPage={setPage} />
        </div>
      </div>
      {!isSuper && <p className="xs muted mt8"><UserRound className="i" style={{ width: 14, height: 14 }} aria-hidden /> {t('posts.mineNote')}</p>}
    </>
  );
}
