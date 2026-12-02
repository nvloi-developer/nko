import { Paginated } from '../application/paginated';

/** Success envelope helpers: { data, meta? }. */
export const ok = <T>(data: T): { data: T } => ({ data });
export const page = <T, R>(p: Paginated<T>, map: (t: T) => R) => ({
  data: p.items.map(map),
  meta: { page: p.page, pageSize: p.pageSize, total: p.total },
});
