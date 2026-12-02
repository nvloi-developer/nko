import { browserStorage } from '@/shared/lib/storage';
import { STORAGE_KEYS } from '@/shared/constants/storage-keys';
import type { FavoriteStore } from '../domain/favorite-store';

/** Guest favorites: school ids in localStorage (unlimited, v0.4). */
export const localFavoriteStore: FavoriteStore & { clear(): void } = {
  async ids() {
    const v = browserStorage.get<unknown>(STORAGE_KEYS.favorites, []);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  },
  async add(id) {
    const cur = await this.ids();
    if (!cur.includes(id)) browserStorage.set(STORAGE_KEYS.favorites, [...cur, id]);
  },
  async remove(id) {
    browserStorage.set(STORAGE_KEYS.favorites, (await this.ids()).filter((x) => x !== id));
  },
  clear() {
    browserStorage.set(STORAGE_KEYS.favorites, null);
  },
};
