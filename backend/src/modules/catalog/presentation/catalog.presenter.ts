import { CatalogItemRecord } from '../application/catalog.repository';

export const presentCatalogItem = (i: CatalogItemRecord) => ({
  id: i.id,
  key: i.key,
  sortOrder: i.sortOrder,
  isActive: i.isActive,
  schoolCount: i.schoolCount,
  updatedAt: i.updatedAt,
  translations: i.translations,
});
