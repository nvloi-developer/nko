'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { TRACKS } from '@/shared/constants/enums';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { useListParams } from '@/features/admin/shared/application/use-list-params';
import { useSearchInput } from '@/features/admin/shared/application/use-search-input';
import { Can } from '@/features/admin/shared/ui/access';
import { ConfirmDialog } from '@/features/admin/shared/ui/confirm-dialog';
import { DataTable, type ColumnDef } from '@/features/admin/shared/ui/data-table';
import { ExportButton } from '@/features/admin/shared/ui/export-button';
import { FilterSelect } from '@/features/admin/shared/ui/filter-select';
import { ListFooter } from '@/features/admin/shared/ui/list-footer';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { Toggle } from '@/features/admin/shared/ui/toggle';
import { STUDENT_FILTER_KEYS, type StudentListItem } from '../domain/student-admin';
import { studentQuery, studentRepository, studentsKey } from '../infrastructure/student.repository';

/** /admin/students — read-only profiles (no editing personal data), lock/unlock, Excel export. */
export function StudentsView() {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const { can } = useAdminSession();
  const canUpdate = can('student:update');
  const { params, page, set, setPage, clear, active } = useListParams(STUDENT_FILTER_KEYS);
  const [keyword, setKeyword] = useSearchInput(params.keyword, (v) => set({ keyword: v }));
  const [locking, setLocking] = useState<StudentListItem | null>(null);
  const q = useQuery({ queryKey: [...studentsKey, params, page], queryFn: () => studentRepository.list(params, page), placeholderData: (p) => p });
  const lock = useAdminMutation(({ s, v }: { s: StudentListItem; v: boolean }) => studentRepository.setLocked(s.id, v), {
    success: (_r, { v }) => (v ? t('students.lockedToast') : t('students.unlockedToast')), invalidate: [studentsKey], onSuccess: () => setLocking(null),
  });

  const columns: ColumnDef<StudentListItem, unknown>[] = [
    { id: 'student', header: t('students.colStudent'), cell: ({ row }) => <><b>{row.original.fullName || '—'}</b><div className="xs muted">{row.original.email}</div></> },
    { id: 'phone', header: t('students.colPhone'), cell: ({ row }) => row.original.phone ?? <span className="muted">—</span> },
    { id: 'type', header: t('students.colType'), meta: { className: 'small' }, cell: ({ row }) => (row.original.profileType ? te(`track.${row.original.profileType}`) : <span className="muted">{t('students.profileNone')}</span>) },
    { id: 'favs', header: t('students.colFavs'), cell: ({ row }) => row.original.favoriteCount },
    { id: 'leads', header: t('students.colLeads'), cell: ({ row }) => row.original.leadCount },
    { id: 'created', header: t('students.colCreated'), meta: { className: 'small' }, cell: ({ row }) => formatDate(row.original.createdAt) },
    { id: 'login', header: t('students.colLastLogin'), meta: { className: 'small' }, cell: ({ row }) => (row.original.lastLoginAt ? formatDateTime(row.original.lastLoginAt) : <span className="muted">—</span>) },
    {
      id: 'active', header: t('students.colActive'), cell: ({ row }) => (
        <span className="row" style={{ gap: 6 }}>
          <Toggle checked={!row.original.isLocked} label={t('students.colActive')} disabled={!canUpdate || lock.isPending} title={canUpdate ? undefined : t('common.noPermissionToEdit')}
            onChange={(on) => (on ? lock.mutate({ s: row.original, v: false }) : setLocking(row.original))} />
          {row.original.isLocked && <span className="xs muted">{t('students.locked')}</span>}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('students.title')} crumb={t('students.crumb')} actions={<Can access="student:export"><ExportButton path={API_ROUTES.admin.studentsExport} query={studentQuery(params)} fallbackName="nko-students.xlsx" /></Can>} />
      <div className="card">
        <div className="filters">
          <input className="inp" type="search" placeholder={t('students.searchPh')} aria-label={t('students.searchPh')} style={{ minWidth: 220 }} value={keyword} onChange={(e) => setKeyword(e.target.value)} />
          <FilterSelect label={t('students.profileType')} allLabel={t('common.all')} value={params.profileType} onChange={(v) => set({ profileType: v })} options={TRACKS.map((s) => ({ value: s, label: te(`track.${s}`) }))} />
          <FilterSelect label={t('students.state')} allLabel={t('common.all')} value={params.isLocked} onChange={(v) => set({ isLocked: v })} options={[{ value: 'false', label: t('students.active') }, { value: 'true', label: t('students.locked') }]} />
          {active && <Button variant="outline" size="xs" onClick={clear}>{t('common.clearFilters')}</Button>}
        </div>
        <DataTable columns={columns} data={q.data?.data} loading={q.isPending} error={q.isError} onRetry={() => void q.refetch()} rowKey={(r) => r.id}
          empty={active ? { title: t('common.emptyFiltered'), action: <Button size="xs" variant="outline" onClick={clear}>{t('common.clearFilters')}</Button> } : undefined} />
        <ListFooter meta={q.data?.meta} onPage={setPage} />
      </div>
      <p className="xs muted mt8">{t('students.note')}</p>
      <ConfirmDialog open={!!locking} onOpenChange={(v) => !v && setLocking(null)} title={t('students.lockT', { name: locking?.fullName || locking?.email || '' })} description={t('students.lockD')} confirmLabel={t('students.lockConfirm')}
        loading={lock.isPending} onConfirm={() => locking && lock.mutate({ s: locking, v: true })} />
    </>
  );
}
