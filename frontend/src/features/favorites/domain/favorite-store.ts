/** Port (Dependency Inversion): FavoriteButton never knows where favorites live (nko-frontend §5b). */
export interface FavoriteStore {
  ids(): Promise<string[]>;
  add(schoolId: string): Promise<void>;
  remove(schoolId: string): Promise<void>;
}
