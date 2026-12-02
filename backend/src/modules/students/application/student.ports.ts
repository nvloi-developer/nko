import { Locale, Track, UserRole } from '../../../shared/domain/constants/enums';
import { Paginated, PageQuery } from '../../../shared/application/paginated';

export const PROFILE_REPOSITORY = Symbol('PROFILE_REPOSITORY');
export const FAVORITE_REPOSITORY = Symbol('FAVORITE_REPOSITORY');

export interface ProfileView {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  profileType: Track | null;
  preferredLocale: Locale;
  isLocked: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface StudentFilter extends PageQuery {
  keyword?: string;
  profileType?: Track;
  isLocked?: boolean;
  from?: Date;
  to?: Date;
}

export interface StudentListItem extends ProfileView {
  favoriteCount: number;
  leadCount: number;
}

export interface ProfileRepository {
  findById(id: string): Promise<ProfileView | null>;
  update(id: string, data: Partial<Pick<ProfileView, 'fullName' | 'phone' | 'profileType' | 'preferredLocale'>>): Promise<void>;
  touchLogin(id: string, at: Date): Promise<void>;
  listStudents(filter: StudentFilter): Promise<Paginated<StudentListItem>>;
  iterateStudents(filter: Omit<StudentFilter, 'page' | 'pageSize'>, max: number): AsyncIterable<StudentListItem>;
  setLocked(id: string, isLocked: boolean): Promise<void>;
}

export interface FavoriteRepository {
  listSchoolIds(userId: string): Promise<string[]>;
  add(userId: string, schoolIds: string[]): Promise<void>; // insert … on conflict do nothing
  remove(userId: string, schoolId: string): Promise<void>;
  filterPublished(schoolIds: string[]): Promise<string[]>;
}
