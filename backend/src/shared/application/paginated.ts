export interface PageQuery {
  page: number;
  pageSize: number;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export const toOffset = ({ page, pageSize }: PageQuery): number => (page - 1) * pageSize;
