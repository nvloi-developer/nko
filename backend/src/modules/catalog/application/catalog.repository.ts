import { CatalogItemProps, CatalogKind } from '../domain/catalog-item';

export const CATALOG_REPOSITORY = Symbol('CATALOG_REPOSITORY');

export interface CatalogItemRecord extends CatalogItemProps {
  id: string;
  schoolCount: number;
  updatedAt: Date;
}

export interface CatalogRepository {
  list(kind: CatalogKind, opts: { includeInactive: boolean }): Promise<CatalogItemRecord[]>;
  findById(kind: CatalogKind, id: string): Promise<CatalogItemRecord | null>;
  create(kind: CatalogKind, props: CatalogItemProps): Promise<string>;
  update(kind: CatalogKind, id: string, props: CatalogItemProps): Promise<void>;
  softDelete(kind: CatalogKind, id: string): Promise<void>;
}
