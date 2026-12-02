import { browserStorage } from '@/shared/lib/storage';
import { STORAGE_KEYS } from '@/shared/constants/storage-keys';
import type { ContactStorage } from '../application/contact-storage';
import type { SavedContact } from '../domain/lead';

export const localContactStorage: ContactStorage = {
  get() {
    const v = browserStorage.get<Partial<SavedContact> | null>(STORAGE_KEYS.leadContact, null);
    return v && typeof v.name === 'string' && typeof v.phone === 'string' ? { name: v.name, phone: v.phone } : null;
  },
  save(c) {
    browserStorage.set(STORAGE_KEYS.leadContact, c);
  },
  forget() {
    browserStorage.set(STORAGE_KEYS.leadContact, null);
  },
};
