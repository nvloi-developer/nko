import type { SavedContact } from '../domain/lead';

/** Port for the remembered contact (adapter: infrastructure/local-contact.storage.ts). */
export interface ContactStorage {
  get(): SavedContact | null;
  save(c: SavedContact): void;
  forget(): void;
}
