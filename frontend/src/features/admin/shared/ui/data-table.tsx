'use client';
import type { ReactNode } from 'react';
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table';
import { useTranslations } from 'next-intl';
import { Inbox } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/states';

export type { ColumnDef };

export interface DataTableProps<T> {
  columns: ColumnDef<T, unknown>[];
  data: T[] | undefined;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  /** Shown when the list is empty; pass the "filtered" text + clear action when filters are on. */
  empty?: { title: ReactNode; action?: ReactNode };
  onRowClick?: (row: T) => void;
  rowKey: (row: T) => string;
  className?: string;
}

/** Server-paginated table (TanStack Table core) with loading / empty / error states. Sorting & paging are done by the API. */
export function DataTable<T>({ columns, data, loading, error, onRetry, empty, onRowClick, rowKey, className = 't' }: DataTableProps<T>) {
  const t = useTranslations('admin.common');
  const table = useReactTable({ data: data ?? [], columns, getCoreRowModel: getCoreRowModel(), getRowId: (r) => rowKey(r) });
  const colCount = columns.length;
  return (
    <div className="tscroll" style={{ border: 'none', borderRadius: 0 }}>
      <table className={className}>
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>{hg.headers.map((h) => <th key={h.id} style={(h.column.columnDef.meta as { thStyle?: React.CSSProperties } | undefined)?.thStyle}>{h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}</th>)}</tr>
          ))}
        </thead>
        <tbody aria-busy={loading || undefined}>
          {loading && !data ? (
            Array.from({ length: 5 }, (_, i) => <tr key={i}><td colSpan={colCount}><Skeleton style={{ height: 18 }} /></td></tr>)
          ) : error ? (
            <tr><td colSpan={colCount} style={{ textAlign: 'center', padding: 32 }}><p className="muted">{t('loadErrorT')}</p>{onRetry && <Button size="xs" variant="outline" className="mt8" onClick={onRetry}>{t('retry')}</Button>}</td></tr>
          ) : table.getRowModel().rows.length === 0 ? (
            <tr><td colSpan={colCount}><div className="empty" style={{ padding: '36px 10px' }}><div className="ic"><Inbox className="i" /></div><p className="muted">{empty?.title ?? t('emptyT')}</p>{empty?.action && <div className="mt8">{empty.action}</div>}</div></td></tr>
          ) : (
            table.getRowModel().rows.map((r) => (
              <tr key={r.id} className={onRowClick ? 'clickable' : undefined} onClick={onRowClick ? () => onRowClick(r.original) : undefined}
                tabIndex={onRowClick ? 0 : undefined} onKeyDown={onRowClick ? (e) => { if (e.key === 'Enter') onRowClick(r.original); } : undefined}>
                {r.getVisibleCells().map((c) => <td key={c.id} className={(c.column.columnDef.meta as { className?: string } | undefined)?.className}>{flexRender(c.column.columnDef.cell, c.getContext())}</td>)}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
