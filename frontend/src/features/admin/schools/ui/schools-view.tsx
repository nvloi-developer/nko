'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { CONTENT_STATUSES, TOP_TIERS } from '@/shared/constants/enums';
import { formatDate, schoolInitials } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { useToast } from '@/shared/ui/toast';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useListParams } from '@/features/admin/shared/application/use-list-params';
import { useSearchInput } from '@/features/admin/shared/application/use-search-input';
import { Can } from '@/features/admin/shared/ui/access';
import { ConfirmDialog } from '@/features/admin/shared/ui/confirm-dialog';
import { DataTable, type ColumnDef } from '@/features/admin/shared/ui/data-table';
import { FilterSelect } from '@/features/admin/shared/ui/filter-select';
import { ListFooter } from '@/features/admin/shared/ui/list-footer';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { ContentStatusBadge } from '@/features/admin/shared/ui/status-badge';
import { Toggle } from '@/features/admin/shared/ui/toggle';
import { nameOf } from '@/features/admin/catalog/domain/catalog';
import { catalogKey, catalogRepository } from '@/features/admin/catalog/infrastructure/catalog.repository';
import { MAX_FEATURED, nextFeaturedOrder, SCHOOL_FILTER_KEYS, type AdminSchoolListItem } from '../domain/school-admin';
import { schoolRepository, schoolsKey } from '../infrastructure/school.repository';

const FEATURED_FILTER = { keyword: '', regionId: '', topTier: '', status: '', isFeatured: 'true' };

/** /admin/schools — filters on the URL, featured toggle (max 6, auto slot), edit/view, soft delete with confirm. */
export function SchoolsView() {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const toast = useToast();
  const router = useRouter();
  const { can } = useAdminSession();
  const canEdit = can('school:update');
  const { params, page, set, setPage, clear, active } = useListParams(SCHOOL_FILTER_KEYS);
  const [keyword, setKeyword] = useSearchInput(params.keyword, (v) => set({ keyword: v }));
  const [toDelete, setToDelete] = useState<AdminSchoolListItem | null>(null);

  const q = useQuery({ queryKey: [...schoolsKey, params, page], queryFn: () => schoolRepository.list(params, page), placeholderData: (p) => p });
  const featured = useQuery({ queryKey: [...schoolsKey, 'featured'], queryFn: () => schoolRepository.list(FEATURED_FILTER, 1), enabled: canEdit });
  const regions = useQuery({ queryKey: catalogKey('region'), queryFn: () => catalogRepository.list('region') });

  const toggleFeatured = useAdminMutation(
    ({ s, on, order }: { s: AdminSchoolListItem; on: boolean; order: number | null }) => schoolRepository.setFeatured(s.id, on, order),
    { success: (_r, v) => (v.on ? t('schools.featuredOn') : t('schools.featuredOff')), invalidate: [schoolsKey] },
  );
  const remove = useAdminMutation((s: AdminSchoolListItem) => schoolRepository.remove(s.id), {
    success: t('common.deleted'), invalidate: [schoolsKey], onSuccess: () => setToDelete(null),
  });

  const onFeatured = (s: AdminSchoolListItem, on: boolean) => {
    if (!on) return toggleFeatured.mutate({ s, on, order: null });
    const order = nextFeaturedOrder((featured.data?.data ?? []).filter((x) => x.id !== s.id).map((x) => x.featuredOrder));
    if (order === null) return toast.show(t('schools.featuredNote'), 'error');
    toggleFeatured.mutate({ s, on, order });
  };

  const columns: ColumnDef<AdminSchoolListItem, unknown>[] = [
    {
      id: 'school', header: t('schools.colSchool'), cell: ({ row: { original: s } }) => (
        <div className="row">
          <span className="cms-logo" aria-hidden>{schoolInitials(s.name)}</span>
          <div><b>{s.name}</b><div className="xs muted"><span lang="ko">{s.koreanName}</span> · /{s.slug}</div></div>
        </div>
      ),
    },
    { id: 'region', header: t('schools.region'), cell: ({ row }) => row.original.regionName },
    { id: 'tier', header: t('schools.topTier'), cell: ({ row }) => (row.original.topTier ? <span className="badge b-brand">{te(`topTier.${row.original.topTier}`)}</span> : <span className="muted small">{t('schools.unranked')}</span>) },
    { id: 'programs', header: t('schools.colPrograms'), cell: ({ row }) => row.original.programCount },
    {
      id: 'featured', header: t('schools.colFeatured'), cell: ({ row: { original: s } }) => (
        <div className="row">
          <Toggle checked={s.isFeatured} label={`${t('schools.featured')}: ${s.name}`} disabled={!canEdit || toggleFeatured.isPending} onChange={(v) => onFeatured(s, v)} />
          {s.isFeatured && s.featuredOrder != null && <span className="badge">#{s.featuredOrder}</span>}
        </div>
      ),
    },
    { id: 'status', header: t('schools.status'), cell: ({ row }) => <ContentStatusBadge status={row.original.status} /> },
    { id: 'updated', header: t('common.updated'), meta: { className: 'small muted' }, cell: ({ row }) => formatDate(row.original.updatedAt) },
    {
      id: 'actions', header: () => <span className="sr-only">{t('common.actions')}</span>, cell: ({ row: { original: s } }) => (
        <div className="row" style={{ gap: 4 }} onClick={(e) => e.stopPropagation()}>
          <Button variant="outline" size="xs" asChild>
            <Link href={ADMIN_ROUTES.school(s.id)}>{canEdit ? <><Pencil className="i" aria-hidden /> {t('common.edit')}</> : <><Eye className="i" aria-hidden /> {t('common.view')}</>}</Link>
          </Button>
          <Can access="school:delete">
            <Button variant="outline" size="xs" style={{ color: 'var(--danger)' }} aria-label={`${t('common.delete')} ${s.name}`} onClick={() => setToDelete(s)}><Trash2 className="i" /></Button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('schools.title')} crumb={t('schools.crumb')}
        actions={<Can access="school:create"><Button size="sm" asChild><Link href={ADMIN_ROUTES.schoolNew}><Plus className="i" aria-hidden /> {t('schools.add')}</Link></Button></Can>} />
      <div className="card">
        <div className="filters">
          <input className="inp" type="search" placeholder={t('schools.searchPh')} aria-label={t('schools.searchPh')} style={{ minWidth: 220 }} value={keyword} onChange={(e) => setKeyword(e.target.value)} />
          <FilterSelect label={t('schools.region')} allLabel={t('common.all')} value={params.regionId} onChange={(v) => set({ regionId: v })}
            options={(regions.data ?? []).map((r) => ({ value: r.id, label: nameOf(r, 'vi') }))} />
          <FilterSelect label={t('schools.topTier')} allLabel={t('common.all')} value={params.topTier} onChange={(v) => set({ topTier: v })}
            options={[...TOP_TIERS.map((x) => ({ value: x, label: te(`topTier.${x}`) })), { value: 'NONE', label: t('schools.unranked') }]} />
          <FilterSelect label={t('schools.status')} allLabel={t('common.all')} value={params.status} onChange={(v) => set({ status: v })}
            options={CONTENT_STATUSES.map((s) => ({ value: s, label: t(`contentStatus.${s}`) }))} />
          <FilterSelect label={t('schools.featured')} allLabel={t('common.all')} value={params.isFeatured} onChange={(v) => set({ isFeatured: v })}
            options={[{ value: 'true', label: t('schools.featuredOnly') }, { value: 'false', label: t('schools.notFeatured') }]} />
          {active && <Button variant="outline" size="xs" onClick={() => clear()}>{t('common.clearFilters')}</Button>}
        </div>
        <DataTable columns={columns} data={q.data?.data} loading={q.isPending} error={q.isError} onRetry={() => void q.refetch()} rowKey={(r) => r.id}
          onRowClick={(r) => router.push(ADMIN_ROUTES.school(r.id))}
          empty={active ? { title: t('common.emptyFiltered'), action: <Button size="xs" variant="outline" onClick={() => clear()}>{t('common.clearFilters')}</Button> } : undefined} />
        <ListFooter meta={q.data?.meta} onPage={setPage} />
      </div>
      <p className="xs muted mt8">{t('schools.featuredNote')}{featured.data && <> ({featured.data.data.length}/{MAX_FEATURED})</>}</p>
      <ConfirmDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)} title={t('schools.deleteT', { name: toDelete?.name ?? '' })}
        description={t('schools.deleteD')} loading={remove.isPending} onConfirm={() => toDelete && remove.mutate(toDelete)} />
    </>
  );
}
