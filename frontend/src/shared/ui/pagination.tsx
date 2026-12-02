'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  labels: { nav: string; prev: string; next: string; page: (n: number) => string };
}

const window5 = (page: number, total: number): (number | '…')[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, page - 1, page, page + 1].filter((n) => n >= 1 && n <= total));
  const arr = [...set].sort((a, b) => a - b);
  return arr.flatMap((n, i) => (i && n - arr[i - 1] > 1 ? (['…', n] as const) : [n]));
};

export function Pagination({ page, totalPages, onChange, labels }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pager" aria-label={labels.nav}>
      <a role="button" tabIndex={0} aria-label={labels.prev} aria-disabled={page <= 1} onClick={() => page > 1 && onChange(page - 1)} onKeyDown={(e) => e.key === 'Enter' && page > 1 && onChange(page - 1)}><ChevronLeft className="i" /></a>
      {window5(page, totalPages).map((n, i) =>
        n === '…' ? <span key={`e${i}`} className="muted" style={{ alignSelf: 'center' }}>…</span> : (
          <a key={n} role="button" tabIndex={0} className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} aria-label={labels.page(n)} onClick={() => onChange(n)} onKeyDown={(e) => e.key === 'Enter' && onChange(n)}>{n}</a>
        ),
      )}
      <a role="button" tabIndex={0} aria-label={labels.next} aria-disabled={page >= totalPages} onClick={() => page < totalPages && onChange(page + 1)} onKeyDown={(e) => e.key === 'Enter' && page < totalPages && onChange(page + 1)}><ChevronRight className="i" /></a>
    </nav>
  );
}
