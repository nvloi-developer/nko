'use client';
import { useTranslations } from 'next-intl';
import { Pagination } from '@/shared/ui/pagination';
import type { PageMeta } from '@/shared/api/http';

/** "Hiển thị 1–20 / 128" + pager under a table. */
export function ListFooter({ meta, onPage }: { meta: PageMeta | undefined; onPage: (n: number) => void }) {
  const t = useTranslations('admin.common');
  if (!meta || meta.total === 0) return null;
  const from = (meta.page - 1) * meta.pageSize + 1;
  const to = Math.min(meta.total, meta.page * meta.pageSize);
  return (
    <div className="row between wrapf" style={{ padding: '12px 14px' }}>
      <span className="small muted">{t('showing', { from, to, total: meta.total })}</span>
      <div style={{ margin: 0 }}>
        <Pagination page={meta.page} totalPages={Math.ceil(meta.total / meta.pageSize)} onChange={onPage}
          labels={{ nav: t('pager.nav'), prev: t('pager.prev'), next: t('pager.next'), page: (n) => t('pager.page', { n }) }} />
      </div>
    </div>
  );
}
