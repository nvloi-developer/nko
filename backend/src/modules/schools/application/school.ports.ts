import { Locale } from '../../../shared/domain/constants/enums';
import { ContentStatus, SchoolTopTier } from '../../../shared/domain/constants/enums';
import { Paginated, PageQuery } from '../../../shared/application/paginated';
import { SchoolSearchCriteria } from '../domain/school-search-criteria';
import { SchoolProps } from '../domain/school';
import { AdminSchoolListItem, SchoolCard, SchoolCompareColumn, SchoolDetail } from './school.read-models';

export const SCHOOL_READER = Symbol('SCHOOL_READER');
export const SCHOOL_WRITER = Symbol('SCHOOL_WRITER');

/** Public reads (published schools only). */
export interface SchoolReader {
  search(criteria: SchoolSearchCriteria): Promise<Paginated<SchoolCard>>;
  findFeatured(limit: number, locale: Locale): Promise<SchoolCard[]>;
  findCardsByIds(ids: string[], locale: Locale): Promise<SchoolCard[]>;
  findDetailBySlug(slug: string, locale: Locale): Promise<Omit<SchoolDetail, 'similarSchools'> | null>;
  findSimilar(schoolId: string, regionId: string, topTier: string | null, limit: number, locale: Locale): Promise<SchoolCard[]>;
  findCompareColumns(slugs: string[], locale: Locale): Promise<SchoolCompareColumn[]>;
}

export interface AdminSchoolQuery extends PageQuery {
  keyword?: string;
  status?: ContentStatus;
  regionId?: string;
  /** 'NONE' = not ranked. */
  topTier?: SchoolTopTier | 'NONE';
  isFeatured?: boolean;
}

export interface SchoolRecord extends SchoolProps {
  id: string;
  updatedAt: Date;
}

/** CMS reads/writes (all statuses, all translations). */
export interface SchoolWriter {
  list(query: AdminSchoolQuery): Promise<Paginated<AdminSchoolListItem>>;
  findById(id: string): Promise<SchoolRecord | null>;
  create(props: SchoolProps, actorId: string): Promise<string>;
  /** Replaces the aggregate (translations, programs, scholarships, media) inside the current transaction. */
  update(id: string, props: SchoolProps, actorId: string): Promise<void>;
  softDelete(id: string, actorId: string): Promise<void>;
  setFeatured(id: string, isFeatured: boolean, featuredOrder: number | null, actorId: string): Promise<void>;
}
